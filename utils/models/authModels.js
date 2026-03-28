let {z} = require("zod")

let loginSchema = z.object({
  username: z.string().min(1, "username is required"),
  password: z.string().min(1, "password is required")
})


let signupSchema = z.object({
  fullname: z.string().min(1, "fullname is required"),
  username: z.string().min(3, "username must be at least 3 characters"),
  password: z.string().min(6, "password must be at least 6 characters")
})
module.exports = {loginSchema,signupSchema}