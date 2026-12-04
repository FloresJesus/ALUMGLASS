## Que cambia

<!-- Resumen en 1 a 3 lineas: que hace este PR y por que. -->

## Caso de uso

<!-- CU que implementa o afecta (p. ej. CU-02 Ver catalogo). Escribir "Ninguno" si es configuracion o entorno. -->

## Tipo de cambio

- [ ] feat: nueva funcionalidad
- [ ] fix: correccion de error
- [ ] chore: configuracion / entorno (Docker, dependencias, settings)
- [ ] refactor: cambio interno sin cambio de comportamiento
- [ ] docs: documentacion
- [ ] test: tests nuevos o corregidos

## Area

- [ ] Backend (Django)
- [ ] Frontend (Next.js)
- [ ] Docker / Compose

## Como probarlo

<!-- Pasos para que el revisor lo verifique. Ejemplo:
1. docker compose up --build -d
2. docker compose exec backend python manage.py migrate
3. Abrir http://localhost:3000/... y hacer ...
-->

## Checklist

- [ ] Probado localmente con `docker compose up`
- [ ] Tests pasan: `docker compose exec backend python manage.py test`
- [ ] Si hay cambios en modelos: migraciones incluidas en el PR
- [ ] Si hay variables nuevas: agregadas a `backend/.env.example`
- [ ] Si cambian `requirements.txt` o `package-lock.json`: avisado que hay que reconstruir con `--build`
- [ ] Sin secretos ni archivos `.env` en el PR

## Cambios en la API

<!-- Endpoints nuevos o modificados: metodo, ruta, cuerpo y respuesta.
Marcar si rompe el contrato con el frontend. Escribir "Ninguno" si no aplica. -->

- [ ] Este PR rompe el contrato de la API (el frontend debe adaptarse)

## Capturas

<!-- Solo para cambios visuales del frontend. Borrar la seccion si no aplica. -->
