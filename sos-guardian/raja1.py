from threading import *
import time
def wish(name):
    for i in range(10):
        print("Good E7vening:",end='')
        time.sleep(2)
        print(name)
t1=Thread(target=wish,args=("Rohit",))
t2=Thread(target=wish,args=("Rahul",))
t1.start()
t2.start()