from aula import Aula
from controladors import purificador_co2, termostat
import csv

aula_g = Aula(" "," ", 0,0,0,0,0)
aula_p = Aula("","",0,0,0,0,0)
aula_lab = Aula("","",0,0,0,0,0)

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
        aula.moviment = int(fila["moviment"])
        aula.nom = (fila["nom"])
        aula.purificador = int(fila["purificador_co2"])
        aula.llums = int(fila["moviment"])

        # Execució dels controladors
        purificador_co2(aula)
        term=int(termostat(aula))
        

        # Mostrar els resultats
        print("Hora:", fila["hora"])
        print("Aula:", aula.nom)
        print("Temperatura:", aula.temperatura, "°C")
        print("CO2:", aula.co2, "ppm")
        print("Moviment:", aula.moviment)
        print("Estat del purificador: ", aula.purificador)
        print("Estat dels llums: ", aula.moviment)
        print("Estat del termostat:", term)
        print("-------------------------")