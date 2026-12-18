const schemaUrl = process.env.GRAPHQL_SCHEMA_URL ?? "http://localhost:8083/graphql/schema";
const config = {
    overwrite: true,
    schema: [
        {
            [schemaUrl]: {
                handleAsSDL: true,
            },
        },
    ],
    documents: "graphql/operations/**/*.graphql",
    generates: {
        "graphql/schema.graphql": {
            plugins: ["schema-ast"],
        },
        "src/generated/": {
            preset: "client",
            plugins: [],
        },
    },
};
export default config;
