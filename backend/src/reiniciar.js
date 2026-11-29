// Script para volver a los datos de ejemplo (npm run seed). Lo uso antes de cada demostración.
import { reiniciarBase } from './db.js';

reiniciarBase();
console.log('Base de datos reiniciada con los datos de ejemplo de AgroValle.');
