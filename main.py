from aula import Aula
import time
from controladors import purificador_co2, termostat


aula_g = Aula("Q1/1003", 19.5, 1200, 300, True, True, 60)
aula_p = Aula("Q4/1005", 19.5, 1200, 300, True, True, 60)
aula_lab = Aula("Q6/1012", 19.5, 1200, 300, True, True, 60)


purificador_co2(aula_g)
purificador_co2(aula_p)
purificador_co2(aula_lab)

termostat(aula_g)
termostat(aula_p)
termostat(aula_lab)




