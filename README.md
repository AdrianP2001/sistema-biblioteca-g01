# Sistema de Biblioteca - G01

Proyecto integrador de la asignatura Desarrollo de Aplicaciones Web.

Aplicación web para administrar el inventario de libros físicos, gestionar préstamos y devoluciones, consultar el catálogo bibliográfico y controlar el acceso y las sanciones de los usuarios de la biblioteca.

## Publicación

El sitio se encuentra publicado en GitHub Pages:
https://adrianp2001.github.io/sistema-biblioteca-g01/

## Primer parcial

- Diseño de todas las páginas con HTML y CSS.
- Navegación entre páginas mediante enlaces.
- Páginas preparadas para las operaciones CRUD (listar, crear, editar y eliminar) del segundo parcial.

## Integrantes y módulos

| N. | Integrante | Módulo | Carpeta | Rama |
| --- | --- | --- | --- | --- |
| 1 | Aristega Sánchez Angel Isaac | Usuarios y Seguridad | `usuarios/` | `usuarios` |
| 2 | Desiderio La Rosa Dalia Sthefania | Libros e Inventario | `libros/` | `libros` |
| 3 | Plaza León Robinson Adrián | Catálogo OPAC y Reservas | `catalogo/`, `reservas/` | `catalogo-reservas` |
| 4 | Suárez Méndez Anthony Orlando | Préstamos y Circulación | `prestamos/` | `prestamos` |
| 5 | Velasco Procel Emanuel Ernesto | Devoluciones, Morosidad y Reportes | `devoluciones/`, `reportes/` | `devoluciones-reportes` |

## Estructura

```text
index.html          portada pública
login.html          inicio de sesión (módulo de usuarios)
panel.html          panel principal con acceso a los módulos
plantilla/          plantilla base para copiar en cada página
css/estilos.css     estilos comunes
css/<modulo>.css    estilos propios de cada módulo
img/                imágenes
usuarios/ libros/ catalogo/ reservas/ prestamos/ devoluciones/ reportes/
```

## Cómo abrir el proyecto

Abrir `index.html` en el navegador o usar la extensión Live Server de Visual Studio Code.

## Reglas de trabajo

1. Cada integrante trabaja en su rama y en la carpeta de su módulo.
2. Las páginas nuevas se crean copiando `plantilla/plantilla.html`.
3. Cada módulo tiene como mínimo `listar.html`, `crear.html`, `editar.html` y `eliminar.html`.
4. Los estilos propios van en el CSS del módulo. `css/estilos.css` solo se modifica avisando al grupo.
5. Los cambios se unen a `main` mediante Pull Request revisado por otro integrante.
6. Commits cortos y en español, por ejemplo: `agregar tabla de prestamos activos`.
