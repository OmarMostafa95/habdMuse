FROM golang:1.23-alpine AS build
WORKDIR /app
COPY backend/go.mod backend/main.go ./backend/
WORKDIR /app/backend
RUN go build -o /nile-roast .

FROM alpine:latest
WORKDIR /app
COPY --from=build /nile-roast /app/nile-roast
COPY frontend /app/frontend
COPY data /app/data
ENV PORT=8080 FRONTEND_DIR=/app/frontend DATA_DIR=/app/data
EXPOSE 8080
CMD ["/app/nile-roast"]
