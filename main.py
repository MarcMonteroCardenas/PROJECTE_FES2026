from aula import Aula
from controladors import purificador_co2, termostat
import csv

# Inicialització de les aules
aula_g = Aula("Q1/1003", 19.5, 450, 300, True, False, 324)
aula_p = Aula("Q4/1005", 20.2, 550, 300, False, False, 180)
aula_lab = Aula("Q6/1012", 21.1, 600, 300, False, False, 240)

# Diccionari d'aules
aules = {
    "Q1/1003": aula_g,
    "Q4/1005": aula_p,
    "Q6/1012": aula_lab
}

with open("dades_simulades.csv", "r") as fitxer:
    lector = csv.DictReader(fitxer)

    for fila in lector:

        aula = aules[fila["nom"]]

        # Actualització dels atributs
        aula.temperatura = float(fila["temperatura"])
        aula.co2 = int(fila["co2"])
        aula.moviment = bool(int(fila["moviment"]))

        # Execució dels controladors
        purificador_co2(aula)
        termostat(aula)

        # Mostrar els resultats
        print("Hora:", fila["hora"])
        print("Aula:", aula.nom)
        print("Temperatura:", aula.temperatura, "°C")
        print("CO2:", aula.co2, "ppm")
        print("Moviment:", aula.moviment)
        print("-------------------------")