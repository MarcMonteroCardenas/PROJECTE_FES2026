def purficador_co2 (aula):
    
    # Control del purificador
    if aula.co2>900:
        aula.purificador_co2 = True

def termostat (aula):
    
    if aula.temperatura < 22 and aula.moviment == True:
        aula.termostat = True
        print (aula.termostat)
    else:
        print(aula.termostat)
        
def iluminacio (aula):
    if aula.lluminositat<500 and llums = False:
        llums= True
    elif aula.lluminositat-

#Funció provisional per inserir valors a mà i tenir més facilitat de detectar i localitzar els possibles errors
#def actualitzacio_aula (aula):
    #aula.temperatura = float(input("Entra la temperatura: "))
    #aula.co2 = float(input("Introdueix la quantitat de co2 de l'aula: "))
    #aula.finestra = int(input("Introduexi l'estat de la finestra (0: tancat, 1:obert): "))
    #aula.lluminositat = int(input("Introdueix la lluminositat de l'aula: "))
    #aula.volum = float(input("Introduexi el volum de l'aula: "))
    
    