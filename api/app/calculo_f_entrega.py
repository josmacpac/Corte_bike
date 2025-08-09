from datetime import timedelta, datetime

def f_entrega(fechaCita, tipoMantenimiento):
    (duracionBasico, duracionCompleto, duracionPremier) = (24, 36, 48)
    fechaCita = datetime.fromisoformat(fechaCita)

    if tipoMantenimiento == "101":
        return  fechaCita + timedelta(hours=duracionBasico)
    elif tipoMantenimiento == "102":
        return fechaCita + timedelta(hours=duracionCompleto)
    elif tipoMantenimiento == "103":
            return fechaCita + timedelta(hours=duracionPremier)
    else:
         raise ValueError("Tipo de mantenimiento no valido")

    