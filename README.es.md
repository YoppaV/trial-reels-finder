# Trial Reels Finder

Extensión de Chrome que enseña qué reels públicos de un perfil de Instagram son **trial reels** (reels de prueba): los que el creador muestra primero a quien no le sigue y que no salen en la cuadrícula del perfil.

## Instalar

1. Descarga este repositorio.
2. Abre `chrome://extensions` y activa el **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige la carpeta.

## Usar

1. Inicia sesión en Instagram y abre `instagram.com/<usuario>/reels/`.
2. Pulsa **Buscar trials** en el panel.
3. Baja por la cuadrícula y vuelve a pulsar para llegar más atrás.
4. **Comprobar** lee la marca de trial en la página de ese reel.

## Cómo funciona

Con sesión iniciada, el servidor de Instagram quita los trials de la pestaña Reels. Sin sesión, los incluye, pero sin marcarlos. La extensión pide la lista sin sesión, sin cookies, y la compara con la cuadrícula que ya tienes en pantalla: lo que falta en la cuadrícula es un trial.

La marca es el campo `is_active_trial`, que solo aparece con sesión.

Comprobado el 23 de diciembre de 2026 en tres cuentas públicas: 25 de 25 reels encontrados eran trials y 6 de 6 reels normales no lo eran. También salen los antiguos; el más viejo comprobado tenía cinco meses.

## Límites

- Un trial que después se compartió con todos pasa a ser un reel normal y no se distingue.
- Los reels borrados no aparecen.
- Si bajas muy deprisa, puede saltarse filas de la cuadrícula y dar un falso trial. En caso de duda, usa **Comprobar**.
- No funciona con cuentas privadas.

## Privacidad y aviso

No hay servidor ni se recoge nada. Solo **Comprobar** usa tu sesión, y solo cuando lo pulsas. No tiene relación con Instagram ni Meta. El acceso automatizado puede ir contra sus condiciones: úsala bajo tu responsabilidad.

Si deja de funcionar, mira «When it breaks» en el [README en inglés](README.md).
