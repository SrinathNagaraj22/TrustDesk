# Stage 1: Build Spring Boot application
FROM maven:3.9-eclipse-temurin-17 AS build

WORKDIR /workspace/backend

COPY backend/pom.xml .
COPY backend/src ./src

RUN mvn -B clean package -DskipTests

# Stage 2: Run application
FROM eclipse-temurin:17-jre

WORKDIR /app/backend

# Copy executable Spring Boot JAR
COPY --from=build /workspace/backend/target/*.jar app.jar

# Copy TrustDesk sample data and knowledge base
COPY data /app/data

# Application port
EXPOSE 8080

ENV SERVER_PORT=8080

ENTRYPOINT ["java", "-jar", "app.jar"]