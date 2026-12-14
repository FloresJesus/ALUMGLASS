FROM node:22.23.5-trixie-slim

WORKDIR /app
RUN mkdir -p /app/.next && chown node:node /app /app/.next

USER node

COPY --chown=node:node package.json package-lock.json ./
RUN npm ci

COPY --chown=node:node . .

EXPOSE 3000

CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0"]
