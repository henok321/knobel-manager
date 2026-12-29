/** @type {import('@rtk-query/codegen-openapi').ConfigFile} */
module.exports = {
  schemaFile: '../../../service/openapi/openapi.yaml',
  apiFile: './baseApi.ts',
  apiImport: 'baseApi',
  outputFile: './api.gen.ts',
  exportName: 'generatedApi',
  hooks: true,
};
