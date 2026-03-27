function unwrapSchemaType(fieldSchema) {
    let current = fieldSchema
  
    while (
      current?._def?.typeName === "ZodOptional" ||
      current?._def?.typeName === "ZodNullable" ||
      current?._def?.typeName === "ZodDefault" ||
      current?._def?.typeName === "ZodEffects"
    ) {
      current = current._def.innerType || current._def.schema
    }
  
    return current
  }
  
  function getFieldType(fieldSchema) {
    let schema = unwrapSchemaType(fieldSchema)
  
    if (!schema || !schema._def) {
      return "string"
    }
  
    let typeName = schema._def.typeName
  
    if (typeName === "ZodNumber" || typeName === "ZodBigInt") {
      return "number"
    }
  
    if (typeName === "ZodDate") {
      return "date"
    }
  
    return "string"
  }
  
  function schemaCrudBuilder(model) {
    let schemaShape = model.schema.shape
    let fields = Object.keys(schemaShape)
  
    let filterableFields = [{ name: "id", type: "number" }]
  
    fields.forEach((fieldName) => {
      filterableFields.push({
        name: fieldName,
        type: getFieldType(schemaShape[fieldName])
      })
    })
  
    return {
      ...model,
      fields,
      filterableFields
    }
  }
  
  function buildCrudModels(models) {
    return models.map((model) => schemaCrudBuilder(model))
  }
  
  module.exports = buildCrudModels