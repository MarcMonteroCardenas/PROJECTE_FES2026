class Aula:
    def __init__(self, nom, temperatura, co2, lluminositat, moviment, purificador, volum):
        # __init__ es com si fos un struct en C pero sense ser-ho, es més aviat un "inicialitzador" de la instancia
        # inicialitzem cada valor que té una classe
        # self fa referencia a la instancia que executa el codi
        self.nom = nom
        self.temperatura = temperatura
        self.co2 = co2
        self.lluminositat = lluminositat
        self.moviment = moviment
        self.purificador = purificador
        self.volum = volum

        self.llums = 0
        self.termostat = 0
        self.finestra = 0
        self.led_co2 = False
