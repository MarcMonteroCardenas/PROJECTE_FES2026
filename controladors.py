def controlador_co2(aula, dt = 1):

    co2_exterior = 400 #suposem que el co2 exterior es de 400ppm

    #K equival al caudal de l'aire volum dividit per el volum de l'aula 
    #K = Q/V, suposem que amb les finestres obertes hi ha una ventilacio del 15 m^3/min i amb les finestres 
    #tancades hi ha un 1.5 m^3/min. El volum de l'aula es definit segons els valors que li donem. 

    # Coeficient de ventilacio
    if aula.finestra:
        k = 10/aula.volum
    else:
        k = 1.5/aula.volum

    # Generacio de CO2
    if aula.moviment: #si hi ha moviment hi ha gent a dins l'aula que genera co2
        G = 20
    else:
        G = 0

    # Equacio diferencial
    derivada = G - k * (aula.co2 - co2_exterior)

    # Metode d'Euler
    aula.co2 = aula.co2 + derivada * dt

    # Control del LED
    aula.led_co2 = aula.co2 > 900