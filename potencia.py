def calcular_potencia(aula):
    P_sensors = 5
    P_llums = 200 * aula.llums
    P_termostat = 1500 * aula.termostat
    P_led = 0.5 * aula.led_co2

    return P_sensors + P_llums + P_termostat + P_led