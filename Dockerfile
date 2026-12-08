FROM node:22-alpine AS frontend

WORKDIR /workspace
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN VITE_FAIRTICKET_API_BASE_URL= npm run build -- --mode render-demo

FROM maven:3.9-eclipse-temurin-21-alpine AS backend

WORKDIR /workspace
COPY backend/fairticket-ai-integration/pom.xml ./
COPY backend/fairticket-ai-integration/src ./src
COPY --from=frontend /workspace/dist ./src/main/resources/static/stagey
RUN mvn -B -DskipTests package

FROM eclipse-temurin:21-jre-alpine AS runtime

WORKDIR /app
COPY --from=backend /workspace/target/fairticket-ai-1.0.0.jar /app/app.jar
RUN addgroup -S stagey && adduser -S -G stagey stagey
USER stagey

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar", "--spring.profiles.active=render-demo"]
