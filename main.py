from aula import Aula
import time
from controladors import controlador_co2, termostat
from potencia.py import calcular_potencia

aula_g = Aula("Q1/1003", 19.5, 1200, 300, True, True, 60)
aula_p = Aula("Q1/1005", 19.5, 1200, 300, True, True, 60)
aula_m = Aula("Q4/1005", 19.5, 1200, 300, True, True, 60)
aula_lab_e = Aula("Q6/2008", 19.5, 1200, 300, True, True, 60)
aula_lab_q = Aula("Q6/1012", 19.5, 1200, 300, True, True, 60)

controlador_co2(aula1)

termostat(aula1)

for minut in range(60):
    controlador_co2(aula1)
    print(minut + 1, aula1.co2, aula1.led_co2)

while True:
    calcular_potencia(aula1)
    print('Potencia: ' + aula1)
    time.sleep(15)