FROM golang:1 AS build
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -o /gate .

FROM scratch
COPY --from=build /gate /gate
USER 65532
ENTRYPOINT ["/gate"]