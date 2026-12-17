class Aula:
    def __init__(self, nom, temperatura, co2, lluminositat, moviment, finestra, volum):
        #__init__ es com si fos un struct en C pero sense ser-ho, es mes haviat un "inicialitzador" de la instancia 
        # incialitzem cada valor que te una clase 
        # self fa referencia a la instancia que executa el codi
        self.nom = nom
        self.temperatura = temperatura
        self.co2 = co2
        self.lluminositat = lluminositat
        self.moviment = moviment
        self.finestra = finestra
        self.volum = volum

        self.llums = False
        self.termostat = False
        self.led_co2 = False

        self.potencia = 0
        # self.energia = 0
    