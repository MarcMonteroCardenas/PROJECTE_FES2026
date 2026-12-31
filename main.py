from aula import Aula
from controladors import purificador_co2, termostat
from pathlib import Path
import csv

CO2_LIMIT = 900
CSV_PATH = Path(__file__).resolve().parent / "dades_simulades.csv"


def executar_simulacio(ruta_csv=CSV_PATH, mostrar_consola=False):
    aula_g = Aula("Q1/1003", 0.0, 0, 0, 0, 0, 0)
    aula_p = Aula("Q4/1005", 0.0, 0, 0, 0, 0, 0)
    aula_lab = Aula("Q6/1012", 0.0, 0, 0, 0, 0, 0)

    # Diccionari d'aules
    aules = {
        "Q1/1003": aula_g,
        "Q4/1005": aula_p,
        "Q6/1012": aula_lab
    }

    resultats = []

    with open(ruta_csv, "r", encoding="utf-8-sig", newline="") as fitxer:
        lector = csv.DictReader(fitxer)

        for fila in lector:
            nom_aula = fila["nom"].strip()
            if nom_aula not in aules:
                aules[nom_aula] = Aula(nom_aula, 0.0, 0, 0, 0, 0, 0)

            aula = aules[nom_aula]

            # Actualització dels atributs
            aula.temperatura = float(fila["temperatura"])
            aula.co2 = int(fila["co2"])
            aula.moviment = int(fila["moviment"])
            aula.nom = nom_aula
            aula.purificador = int(fila["purificador_co2"])
            aula.llums = int(fila["moviment"])

            # Execució dels controladors
            purificador_co2(aula)
            term = int(termostat(aula))

            registre = {
                "hora": fila["hora"].strip(),
                "nom": aula.nom,
                "temperatura": aula.temperatura,
                "co2": aula.co2,
                "moviment": aula.moviment,
                "purificador_co2": aula.purificador,
                "llums": aula.llums,
                "termostat": term,
                "alerta_co2": aula.co2 > CO2_LIMIT,
            }
            resultats.append(registre)

            if mostrar_consola:
                # Mostrar els resultats
                print("Hora:", registre["hora"])
                print("Aula:", aula.nom)
                print("Temperatura:", aula.temperatura, "°C")
                print("CO2:", aula.co2, "ppm")
                print("Moviment:", aula.moviment)
                print("Estat del purificador:", aula.purificador)
                print("Estat dels llums:", aula.llums)
                print("Estat del termostat:", term)
                print("-------------------------")

    return resultats


if __name__ == "__main__":
    executar_simulacio(mostrar_consola=True)
