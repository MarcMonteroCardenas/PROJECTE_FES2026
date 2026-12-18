class Aula:
    def __init__(self, nom, temperatura, co2, lluminositat, moviment, purificador, volum):
        #__init__ es com si fos un struct en C pero sense ser-ho, es més aviat un "inicialitzador" de la instancia 
        # incialitzem cada valor que té una clase 
        # self fa referencia a la instancia que executa el codi
        self.nom = nom
        self.temperatura = temperatura
        self.co2 = co2
        self.lluminositat = lluminositat
        self.moviment = moviment
        self.puriificador = purificador
        self.volum = volum

        self.llums = False
        self.termostat = False
        self.purificador = False
        
    