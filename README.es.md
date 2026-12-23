# Trial Reels Finder

Extensión de Chrome que añade una pestaña **Trials** a los perfiles de Instagram, con los reels de prueba de cualquier cuenta pública: los que el creador enseña primero a quien no le sigue y que no salen en su perfil.

![Pestaña Trials en un perfil](docs/grid.png)

![Un trial abierto en el visor](docs/viewer.png)

*Perfil de demostración con datos inventados.*

## Instalar

1. Descarga este repositorio (**Code → Download ZIP**) y descomprímelo.
2. Abre `chrome://extensions` y activa el **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige la carpeta.

## Usar

Abre un perfil público y pulsa el icono del matraz, junto a Publicaciones y Reels. Baja para cargar los más antiguos, hasta el historial completo. Funciona con o sin sesión iniciada.

Pulsa un trial para verlo sin salir del perfil, con su texto, los comentarios públicos, las visualizaciones, los me gusta, la interacción y la duración. Con las flechas del teclado pasas al siguiente.

Cada reel lleva su fecha, sus visualizaciones y una puntuación: sus visualizaciones entre la mediana de los trials cargados. A partir de `2x` se destaca.

## Cómo funciona

A quien entra sin cuenta, Instagram le da dos listas públicas: la de Reels incluye los trials sin marcarlos y la de Publicaciones los deja fuera. La extensión pide las dos sin cookies y muestra lo que está en la primera y falta en la segunda.

Comprobado el 23 de diciembre de 2026 en tres cuentas públicas: 140 de 142 resultados eran trials. Los otros 2 eran reels publicados solo en la pestaña Reels. También salen los antiguos; el más viejo comprobado tenía cinco meses.

## Límites

- Un trial que después se compartió con todos pasa a ser un reel normal y no se distingue.
- Un reel publicado solo en la pestaña Reels puede salir como trial, sobre todo si es antiguo o no hay sesión iniciada.
- No salen los reels borrados ni las cuentas privadas.

## Privacidad y aviso

No hay servidor ni se recoge nada. Las peticiones de la extensión van directas a Instagram desde tu conexión y sin cookies, así que no se asocian a tu cuenta.

Si tienes la sesión iniciada y abres Trials desde otra pestaña del perfil, la extensión pasa antes a la de Reels. Ahí Instagram carga su propia cuadrícula con tu sesión, como si hubieras pulsado tú.

Los resultados se guardan en memoria 30 minutos y desaparecen al recargar o cerrar la página. Si Instagram da un error, la búsqueda se para y solo sigue si pulsas **Reintentar**.

No tiene relación con Instagram ni Meta. El acceso automatizado puede ir contra sus condiciones: úsala bajo tu responsabilidad.

Si deja de funcionar, mira «When it breaks» en el [README en inglés](README.md).
