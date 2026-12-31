def purificador_co2(aula):
    # Control del purificador: s'encén (1) si el CO2 supera els 900 ppm i s'apaga (0) en cas contrari
    if aula.co2 > 900:
        aula.purificador = 1
    else:
        aula.purificador = 0
    return aula.purificador


def termostat(aula):
    # Control del termòstat: s'encén (1) si la temperatura és inferior a 22 °C i hi ha moviment
    if aula.temperatura < 22 and aula.moviment == 1:
        aula.termostat = 1
    else:
        aula.termostat = 0
    return aula.termostat


def controlador_co2(aula, dt=1):
    co2_exterior = 400  # suposem que el co2 exterior es de 400 ppm

    # K equival al cabal d'aire dividit pel volum de l'aula (K = Q / V).
    # Suposem ventilacio de 10 m^3/min amb finestres obertes i 1.5 m^3/min amb finestres tancades.
    volum = aula.volum if aula.volum > 0 else 150

    # Coeficient de ventilacio
    if aula.finestra:
        k = 10 / volum
    else:
        k = 1.5 / volum

    # Generacio de CO2
    if aula.moviment:  # si hi ha moviment hi ha gent a dins l'aula que genera co2
        G = 20
    else:
        G = 0

    # Equacio diferencial
    derivada = G - k * (aula.co2 - co2_exterior)

    # Metode d'Euler
    aula.co2 = aula.co2 + derivada * dt

    # Control del LED
    aula.led_co2 = aula.co2 > 900
    return aula.co2


def actualitzacio_aula(aula):
    aula.temperatura = float(input("Entra la temperatura: "))
    aula.co2 = float(input("Introdueix la quantitat de co2 de l'aula: "))
    aula.finestra = int(input("Introdueixi l'estat de la finestra (0: tancat, 1: obert): "))
    aula.lluminositat = int(input("Introdueix la lluminositat de l'aula: "))
    aula.volum = float(input("Introdueixi el volum de l'aula: "))
