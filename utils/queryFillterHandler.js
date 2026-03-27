function filterHandler(query, model) {
    console.log(query);
    
    let values = []
    let whereParts = []
    let limit = null
  
    let filterableFields = model.filterableFields || []
    
  
    for (let key in query) {
      let value = query[key]
  
      if (key == "limit") {
        if (!isNaN(Number(value)) && Number(value) > 0) {
          limit = Number(value)
        }
        continue
      }
  
      let matchedField = filterableFields.find((field) => {
        return (
          key == field.name ||
          key == `${field.name}_gt` ||
          key == `${field.name}_gte` ||
          key == `${field.name}_lt` ||
          key == `${field.name}_lte` ||
          key == `${field.name}_min` ||
          key == `${field.name}_max` ||
          key == `${field.name}_from` ||
          key == `${field.name}_to`
        )
      })
      
      
      if (!matchedField) {
        continue
      }
  
      if (key == matchedField.name) {
        values.push(value)
        whereParts.push(`${matchedField.name} = $${values.length}`)
        continue
      }
  
      if (
        matchedField.type == "number" ||
        matchedField.type == "date" ||
        matchedField.type == "timestamp" ||
        matchedField.type == "string" 
      ) {
        if (key == `${matchedField.name}_gt`) {
          values.push(value)
          whereParts.push(`${matchedField.name} > $${values.length}`)
          continue
        }
  
        if (key == `${matchedField.name}_gte`) {
          values.push(value)
          whereParts.push(`${matchedField.name} >= $${values.length}`)
          continue
        }
  
        if (key == `${matchedField.name}_lt`) {
          values.push(value)
          whereParts.push(`${matchedField.name} < $${values.length}`)
          continue
        }
  
        if (key == `${matchedField.name}_lte`) {
          values.push(value)
          whereParts.push(`${matchedField.name} <= $${values.length}`)
          continue
        }
  
        if (key == `${matchedField.name}_min`) {
          values.push(value)
          whereParts.push(`${matchedField.name} >= $${values.length}`)
          continue
        }
  
        if (key == `${matchedField.name}_max`) {
          values.push(value)
          whereParts.push(`${matchedField.name} <= $${values.length}`)
          continue
        }
  
        if (key == `${matchedField.name}_from`) {
          values.push(value)
          whereParts.push(`${matchedField.name} >= $${values.length}`)
          continue
        }
  
        if (key == `${matchedField.name}_to`) {
          values.push(value)
          whereParts.push(`${matchedField.name} <= $${values.length}`)
          continue
        }
      }
    }
  
    let whereClause = whereParts.length > 0 ? `WHERE ${whereParts.join(" AND ")}` : ""
    let limitClause = limit ? `LIMIT ${limit}` : ""
  
    return {
      whereClause,
      limitClause,
      values
    }
  }
  
  module.exports = filterHandler