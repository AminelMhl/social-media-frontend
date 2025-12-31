FROM node:20-alpine

WORKDIR /usr/src/app

COPY package.json tsconfig.json next.config.mjs next-env.d.ts ./

RUN npm install

COPY pages ./pages

RUN npm run build

CMD ["npm", "start"]

