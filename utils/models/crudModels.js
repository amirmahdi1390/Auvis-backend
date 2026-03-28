let {z} = require("zod")
let crudModelBuilder = require("../crudModelBuilder")
const RAW_CRUD_MODELS = [
    {
      route: 'products',
      table: 'products',
      schema: z.object({
        name: z.string().min(1, "name is required"),
        type: z.string().min(1, "type is required"),
        description: z.string().nullable().optional()
      })
    },
    {
      route: 'purities',
      table: 'purities',
      schema: z.object({
        purity: z.string().min(1, "purity is required"),
        manuafacturing_country: z.string().nullable().optional()
      })
    },
    {
      route: 'weight-units',
      table: 'weight_units',
      schema: z.object({
        name: z.string().min(1, "name is required"),
        conversion_to_gram: z.number({
          invalid_type_error: "conversion_to_gram must be a number"
        })
      })
    },
    {
      route: 'persons',
      table: 'persons',
      schema: z.object({
        name: z.string().min(1, "name is required"),
        photo: z.string().nullable().optional(),
        description: z.string().nullable().optional(),
        type_id: z.number().int().nullable().optional(),
        address: z.string().nullable().optional(),
        company_id: z.number().int().nullable().optional(),
        phone: z.string().nullable().optional(),
        phone_2: z.string().nullable().optional()
      })
    },
    {
      route: 'companies',
      table: 'companies',
      schema: z.object({
        name: z.string().min(1, "name is required"),
        addresss: z.string().nullable().optional(),
        phone: z.string().nullable().optional(),
        phone_2: z.string().nullable().optional()
      })
    },
    {
      route: 'employees',
      table: 'employees',
      schema: z.object({
        name: z.string().min(1, "name is required"),
        photo: z.string().nullable().optional(),
        phone: z.string().nullable().optional(),
        address: z.string().nullable().optional(),
        position_id: z.number().int().nullable().optional(),
        phone_2: z.string().nullable().optional(),
        age: z.number().int().nullable().optional()
      })
    },
    {
      route: 'positions',
      table: 'positions',
      schema: z.object({
        name: z.string().min(1, "name is required")
      })
    },
    {
      route: 'permissions',
      table: 'peremissions',
      schema: z.object({
        name: z.string().min(1, "name is required"),
        delete: z.boolean().nullable().optional(),
        edit: z.boolean().nullable().optional(),
        add: z.boolean().nullable().optional(),
        purchase: z.boolean().nullable().optional(),
        sale: z.boolean().nullable().optional(),
        employee_id: z.number().int().nullable().optional(),
        pay: z.boolean().nullable().optional(),
        trade: z.boolean().nullable().optional()
      })
    },
    {
      route: 'payment-categories',
      table: 'payment_category',
      schema: z.object({
        name: z.string().min(1, "name is required"),
        description: z.string().nullable().optional()
      })
    },
    {
      route: 'person-types',
      table: 'person_type',
      schema: z.object({
        type: z.string().min(1, "type is required")
      })
    },
    {
      route: 'person-accounts',
      table: 'person_accounts',
      schema: z.object({
        person_id: z.number().int(),
        account_type_id: z.number().int(),
        amount: z.number(),
        description: z.string().nullable().optional()
      })
    },
    {
      route: 'accounts',
      table: 'accounts',
      schema: z.object({
        type: z.string().min(1, "type is required")
      })
    },
    {
      route: 'transaction-types',
      table: 'transactions_type',
      schema: z.object({
        type: z.string().min(1, "type is required")
      })
    },
    {
      route: 'cash',
      table: 'cash',
      schema: z.object({
        name: z.string().min(1, "name is required"),
        balance: z.number(),
        date: z.string().min(1, "date is required")
      })
    },
    {
      route: 'jewelry-categories',
      table: 'jewelry_categories',
      schema: z.object({
        weight: z.number(),
        price: z.number(),
        total_quantity: z.number().int(),
        photo: z.string().nullable().optional()
      })
    },
    {
      route: 'gold-categories',
      table: 'gold_categories',
      schema: z.object({
        total_quantity: z.number().int(),
        total_weight: z.number(),
        manufacturing_cost: z.number(),
        price: z.number()
      })
    },
    {
      route: 'commodity-categories',
      table: 'commodity_categories',
      schema: z.object({
        total_quantity: z.number().int(),
        price: z.number(),
        photo: z.string().nullable().optional()
      })
    },
    {
      route: 'coin-categories',
      table: 'coin_categories',
      schema: z.object({
        total_quantity: z.number().int(),
        weight: z.number(),
        price: z.number(),
        purity_id: z.number().int(),
        photo: z.string().nullable().optional()
      })
    }
  ];
  
  const CRUD_MODELS = crudModelBuilder(RAW_CRUD_MODELS)
  
  module.exports = CRUD_MODELS