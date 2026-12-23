# <img src="icons/128.png" width="42" align="left" alt=""> Trial Reels Finder

Mira los reels de prueba de cualquier cuenta pública de Instagram, desde su propio perfil.

Los creadores usan los reels de prueba (*trial reels*) para probar ideas con gente que no les sigue, y esos reels no salen en su perfil. Esta extensión de Chrome añade una pestaña **Trials** que los enseña.

![Pestaña Trials en un perfil](docs/grid.png)

[Read in English](README.md)

## Instalar

1. [Descarga el ZIP](https://github.com/YoppaV/trial-reels-finder/archive/refs/heads/main.zip) y descomprímelo.
2. Abre `chrome://extensions` y activa el **Modo de desarrollador**.
3. Pulsa **Cargar descomprimida** y elige la carpeta descomprimida.

Después abre un perfil público y pulsa el matraz, junto a Publicaciones y Reels.

## Qué puedes hacer

- **Ver los trials actuales y los pasados.** Baja para cargar los más antiguos.
- **Detectar lo que funciona.** Cada trial indica cuántas veces supera la mediana de visualizaciones de los trials de la cuenta. A partir de `2x` se destaca.
- **Verlos sin salir del perfil**, con sonido, texto y comentarios públicos.
- **Consultar los datos:** visualizaciones, me gusta, comentarios, interacción y duración.
- **Moverte con el teclado:** flechas para cambiar de trial y `Esc` para cerrar.

Funciona con o sin sesión de Instagram, en modo claro y oscuro, en español e inglés.

![Un trial abierto en el visor](docs/viewer.png)

*Las capturas son de un perfil inventado.*

## Preguntas

**¿Es gratis?** Sí. Sin registro ni plan de pago.

**¿Usa mi cuenta?** Las peticiones de la extensión van sin cookies, así que no se asocian a tu cuenta. Sí salen de tu conexión a internet. Si tienes la sesión iniciada, también abre la pestaña Reels del perfil, que Instagram carga con tu sesión como siempre.

**¿Recoge algún dato?** No. No hay servidor. Los resultados se quedan en memoria 30 minutos como mucho y desaparecen al recargar o cerrar la página.

**¿Se entera el creador?** La extensión no sigue, ni da me gusta, ni comenta, ni escribe a nadie.

**¿Por qué falta un trial?** Si el creador lo compartió después con todos, ya es un reel normal. Tampoco salen los reels borrados ni las cuentas privadas.

**¿Por qué sale un reel que no es un trial?** Los publicados solo en la pestaña Reels se ven igual desde fuera, así que alguno puede colarse.

**Dice que Instagram ha respondido con un error.** Son demasiadas peticiones en poco tiempo. Espera un rato y pulsa **Reintentar**.

## Cómo funciona

A quien entra sin cuenta, Instagram le da dos listas del mismo perfil. La de Reels incluye los trials, sin marcarlos. La de Publicaciones los deja fuera. La extensión las compara y enseña la diferencia.

## Colaborar

Los fallos y las ideas son bienvenidos en [Issues](https://github.com/YoppaV/trial-reels-finder/issues). Instagram cambia a menudo: si la extensión deja de funcionar, [CONTRIBUTING.md](CONTRIBUTING.md) (en inglés) explica cómo arreglarla.

## Aviso

No tiene relación con Instagram ni con Meta. El acceso automatizado puede ir contra sus condiciones: úsala bajo tu responsabilidad.

[Licencia MIT](LICENSE)
