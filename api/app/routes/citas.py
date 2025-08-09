from flask import Blueprint, request, jsonify
from app import db
from app.models import Cita, EstadoCitaEnum ##importamos la clase Cita
from datetime import datetime, timedelta, date, time
from flask_jwt_extended import create_access_token
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt, verify_jwt_in_request
from app.utils.auth_decorators import verificar_rol 
from app import  calculo_f_entrega as c
from app import asignar_tecnico as t 
from sqlalchemy import func





bp = Blueprint('citas', __name__, url_prefix='/api/citas')

@bp.route('/', methods=['POST'])
@jwt_required()
def crear_cita():
    data = request.get_json()

    idUsuario = int(data.get("idUsuario"))
    fechaCita = data.get("fechaHoraCita")
    cantidadBicis = int(data.get("cantidadBicis"))
    tipoMantenimiento = data.get("tipoMantenimiento")
    descripcionCita = data.get("descripcionCita")

    fechaEntrega = c.f_entrega(fechaCita, tipoMantenimiento)
    tecnicoAsignado = t.asignar_tecnico(fechaCita)

    
    
    print(data)
    print("fecha de entrega", fechaEntrega)
    print("tecnico asignado", tecnicoAsignado)
    


    if not all([idUsuario, fechaCita, cantidadBicis, fechaEntrega, tecnicoAsignado, tipoMantenimiento, descripcionCita]):
        return jsonify({"error": "Faltan campos obligatorios"}), 400
    
    nueva_cita = Cita(usuario_id = idUsuario, cantidad = cantidadBicis, descripcion = descripcionCita , fecha_ingreso = fechaCita, fecha_entrega= fechaEntrega, servicio_id = int(tipoMantenimiento), tecnico_id = tecnicoAsignado, estado = EstadoCitaEnum.pendiente)
    print(nueva_cita)
    db.session.add(nueva_cita)
    db.session.commit()

    return jsonify({
        "mensaje": "Cita registrada con éxito",
        "idCita": nueva_cita.id,  ##aqui debemos devolver el id generado en la base de datos 
        "fecha_entrega": nueva_cita.fecha_entrega
    }), 201




@bp.route('/', methods=['GET'])
def listar_citas():
    citas = Cita.query.all()
    resultado = [{
        "id": c.id,
        "nombre_cliente": c.nombre_cliente,
        "tipo_mantenimiento": c.tipo_mantenimiento,
        "fecha_solicitada": c.fecha_solicitada.isoformat(),
        "fecha_entrega_estimada": c.fecha_entrega_estimada.isoformat(),
        "estado": c.estado
    } for c in citas]
    return jsonify(resultado)

@bp.route('/mis_citas', methods=['GET'])
@jwt_required()
def listar_citas_usuario():
    usuario_actual = get_jwt_identity()
    citas = Cita.query.filter_by(usuario_id=usuario_actual, estado=EstadoCitaEnum.pendiente).all()

   
    resultado = [{
        "id": c.id,
        "fecha_ingreso": c.fecha_ingreso.isoformat(),
        "fecha_entrega": c.fecha_entrega.isoformat(),
        "estado": c.estado.value if hasattr(c.estado, 'value') else c.estado,
        "descripcion": c.descripcion,
        "cantidad": c.cantidad,
        "tecnico": c.tecnico.nombre if c.tecnico else "No asignado",
        "tipo_mantenimiento": c.servicio.nombre if c.servicio else "Desconocido"
    } for c in citas]

    return jsonify(resultado)



@bp.route("/horarios_disponibles", methods=["GET"])
@jwt_required()
def horarios_disponibles(): 

    fecha_consulta_str = request.args.get("fecha") #esta fecha viene del frontend
    if not fecha_consulta_str:
        return {"error": "Falta la fecha"}, 400
    
    try:
        fecha_consulta_obj = date.fromisoformat(fecha_consulta_str)
    except ValueError:
        return {"error": "Formato de fecha inválido"}, 400

    def generar_horarios(inicio="09:00", final="19:00", intervalo=30):
        horarios = []
        hora_actual = datetime.strptime(inicio, "%H:%M")
        hora_fin = datetime.strptime(final, "%H:%M")

        while hora_actual < hora_fin:
            horarios.append(hora_actual.strftime("%H:%M"))
            hora_actual += timedelta(minutes=intervalo)

        return horarios

    horarios_disponibles = []
    capacidad = 1  ## capacidad para recibir clientes en cada horario
    horarios_posibles = generar_horarios()

    for h in horarios_posibles:
        
        hora_obj = time.fromisoformat(h)
        conteo = db.session.query(Cita).filter(func.date(Cita.fecha_ingreso) == fecha_consulta_obj).filter(func.time(Cita.fecha_ingreso) == hora_obj).count()

        if conteo < capacidad:
            horarios_disponibles.append(h)

    return {"disponibles": horarios_disponibles}
