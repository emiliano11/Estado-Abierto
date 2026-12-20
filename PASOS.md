# Cómo poner en marcha la actualización semanal

Todo es gratis. Las cuentas y las conexiones las hacés vos.

1. Creá una cuenta en GitHub (github.com) y un repositorio **público** y vacío llamado `estado-abierto`.
2. Subí estos archivos al repositorio. Dos maneras:
   - **Fácil:** conectá tu GitHub a Claude y avisale; Claude sube los archivos.
   - **A mano:** en el repositorio tocá *Add file > Upload files* y arrastrá todo lo de esta carpeta.
     La carpeta `.github` suele quedar oculta y no se sube arrastrando: creala con
     *Add file > Create new file*, escribí como nombre `.github/workflows/actualizar.yml`
     y pegá adentro el contenido de ese archivo.
3. En Netlify: *Add new project > Import an existing project > GitHub* y elegí `estado-abierto`.
   No cambies nada: Netlify lee `netlify.toml` y publica la carpeta `sitio`.
   Si el proyecto queda privado, pasalo a público.
4. En GitHub, pestaña **Actions**: si te pide habilitarlas, aceptá. Entrá a
   *Actualizar compras cada semana* y tocá **Run workflow** para la primera corrida.
   Desde ahí corre sola cada lunes a las 6 de la mañana de Uruguay.
5. Dominio: en Netlify, *Domain management*, agregá `estadoabierto.uy` y aceptá Netlify DNS.
   Copiá los 4 servidores que te da y ponelos como servidores DNS (nameservers) del dominio
   en el Área de Clientes de HostingenlaWeb. Puede tardar hasta un día.

Si una corrida falla, GitHub te manda un mail. Pasale a Claude el texto del error.
Si sale una fuente nueva (por ejemplo la Memoria anual del Tribunal de Cuentas), el programa
abre un aviso en la pestaña *Issues* del repositorio.
