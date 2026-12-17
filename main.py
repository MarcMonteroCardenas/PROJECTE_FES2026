from aula import Aula
from controladors import controlador_co2, termostat

aula1 = Aula("Aula 1", 19.5, 1200, 300, True, True, 60) 

controlador_co2(aula1)

termostat(aula1)

for minut in range(60):
    controlador_co2(aula1)
    print(minut + 1, aula1.co2, aula1.led_co2)
