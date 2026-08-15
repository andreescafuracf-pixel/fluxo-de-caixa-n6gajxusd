import pb from '@/lib/pocketbase/client'
import { Transaction, ExpenseCategory, Settings, AuditLog, User } from '@/types'

export const transactionService = {
  async getAll(): Promise<Transaction[]> {
    return await pb.collection('transactions').getFullList<Transaction>({
      sort: '-data,-created',
      expand: 'categoria,created_by,updated_by',
    })
  },

  async getFiltered(filterStr?: string): Promise<Transaction[]> {
    return await pb.collection('transactions').getFullList<Transaction>({
      filter: filterStr || '',
      sort: '-data,-created',
      expand: 'categoria,created_by,updated_by',
    })
  },

  async create(data: Partial<Transaction>): Promise<Transaction> {
    const userId = pb.authStore.record?.id
    return await pb.collection('transactions').create<Transaction>({
      ...data,
      created_by: userId,
    })
  },

  async update(id: string, data: Partial<Transaction>): Promise<Transaction> {
    const userId = pb.authStore.record?.id
    return await pb.collection('transactions').update<Transaction>(id, {
      ...data,
      updated_by: userId,
    })
  },

  async delete(id: string): Promise<boolean> {
    return await pb.collection('transactions').delete(id)
  },
}

export const categoryService = {
  async getAll(): Promise<ExpenseCategory[]> {
    return await pb.collection('expense_categories').getFullList<ExpenseCategory>({
      sort: 'nome',
    })
  },

  async create(data: Partial<ExpenseCategory>): Promise<ExpenseCategory> {
    const userId = pb.authStore.record?.id
    return await pb.collection('expense_categories').create<ExpenseCategory>({
      ...data,
      created_by: userId,
    })
  },

  async update(id: string, data: Partial<ExpenseCategory>): Promise<ExpenseCategory> {
    return await pb.collection('expense_categories').update<ExpenseCategory>(id, data)
  },

  async delete(id: string): Promise<boolean> {
    return await pb.collection('expense_categories').delete(id)
  },
}

export const settingsService = {
  async get(): Promise<Settings | null> {
    try {
      const records = await pb.collection('settings').getFullList<Settings>()
      return records[0] || null
    } catch {
      return null
    }
  },

  async update(id: string, data: Partial<Settings>): Promise<Settings> {
    const userId = pb.authStore.record?.id
    return await pb.collection('settings').update<Settings>(id, {
      ...data,
      updated_by: userId,
    })
  },

  async create(data: Partial<Settings>): Promise<Settings> {
    const userId = pb.authStore.record?.id
    return await pb.collection('settings').create<Settings>({
      ...data,
      updated_by: userId,
    })
  },
}

export const userService = {
  async getAll(): Promise<User[]> {
    return await pb.collection('users').getFullList<User>({
      sort: 'name',
    })
  },

  async updateRole(id: string, role: 'basic' | 'master'): Promise<User> {
    return await pb.collection('users').update<User>(id, { role })
  },

  async updateAtivo(id: string, ativo: boolean): Promise<User> {
    return await pb.collection('users').update<User>(id, { ativo })
  },

  async createUser(data: {
    name: string
    email?: string
    role: 'basic' | 'master'
    password?: string
  }): Promise<User> {
    // PocketBase requires a unique email for auth records. Since login is
    // done by `name`, email is optional on the UI — when omitted we generate
    // a deterministic, unique placeholder from the name so the record can be
    // created without collisions.
    const email =
      data.email && data.email.trim() !== ''
        ? data.email.trim()
        : `nome+${data.name
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '.')}@local.fluxodecaixa`

    return await pb.collection('users').create<User>({
      ...data,
      email,
      emailVisibility: false,
      password: data.password || 'Skip@Pass',
      passwordConfirm: data.password || 'Skip@Pass',
      ativo: true,
    })
  },
}

export const auditService = {
  async getAll(): Promise<AuditLog[]> {
    return await pb.collection('audit_logs').getFullList<AuditLog>({
      sort: '-created',
      expand: 'usuario',
    })
  },
}
