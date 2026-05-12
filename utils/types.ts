export interface PasswordEntry {
  id: string
  title: string
  username: string
  password: string
  url: string
  createdAt: number
}

export interface NoteEntry {
  id: string
  title: string
  content: string
  createdAt: number
}

export interface EmailEntry {
  id: string
  label: string
  email: string
  password: string
  provider: string
  createdAt: number
}

export interface ImageEntry {
  id: string
  label: string
  uri: string
  createdAt: number
}

export interface VaultData {
  passwords: PasswordEntry[]
  notes: NoteEntry[]
  emails: EmailEntry[]
  images: ImageEntry[]
}
