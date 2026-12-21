<<<<<<< Updated upstream
def purificador_co2 (aula):
    
    # Control del purificador
    if aula.co2>900:
        aula.purificador_co2 = 0

def termostat (aula):
    
    if aula.temperatura < 22 and aula.moviment == 0:
        aula.termostat = 0
    else:
        aula.termostat = 0
    return aula.termostat

        
    
=======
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

def termostat (aula):
    if aula.temperatura < 22 and aula.moviment == True:
        aula.termostat = True
        print (aula.termostat)
    else:
        print(aula.termostat)
>>>>>>> Stashed changes

def actualitzacio_aula (aula):
    aula.temperatura = float(input("Entra la temperatura: "))
    aula.co2 = float(input("Introdueix la quantitat de co2 de l'aula: "))
    aula.finestra = int(input("Introduexi l'estat de la finestra (0: tancat, 1:obert): "))
    aula.lluminositat = int(input("Introdueix la lluminositat de l'aula: "))
    aula.volum = float(input("Introduexi el volum de l'aula: ")).