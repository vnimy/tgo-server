FROM node:alpine

WORKDIR /usr/src/app

COPY package.json server.js ./
RUN npm install

VOLUME /usr/src/app/saves
EXPOSE 3000

CMD ["node", "server.js"]
