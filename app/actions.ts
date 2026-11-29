'use server'
import 'server-only'
import {
  createServerActionClient,
  createServerComponentClient
} from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { Database } from '@/lib/db_types'
import { revalidatePath } from 'next/cache'

import { type Chat } from '@/lib/types'

// Reads run inside the chat page render. The action client persists a
// refreshed session with cookies().set, which the edge runtime rejects
// outside a Server Action. That rejection comes back as a query error and
// the history drawer renders as empty. Middleware refreshes the cookie.
// These reads only need the session already on the request.
function chatReader(cookieStore: ReturnType<typeof cookies>) {
  return createServerComponentClient<Database>({
    cookies: () => cookieStore
  })
}

export async function getChats(userId?: string | null) {
  console.log('getChats called with userId:', userId)
  if (!userId) {
    console.log('No userId provided, returning empty array')
    return []
  }
  try {
    const supabase = chatReader(cookies())

    console.log('Querying chats for userId (no JSON order):', userId)
    const { data, error } = await supabase
      .from('chats')
      .select('id, payload')
      .eq('user_id', userId)

    if (error) {
      console.error('getChats error:', error)
      return []
    }

    const chats = (data ?? [])
      .map((row: any) => row?.payload as Chat)
      .sort((a: any, b: any) => (b?.createdAt ?? 0) - (a?.createdAt ?? 0))

    console.log('Returning chats:', chats.length)
    return chats
  } catch (error) {
    console.error('Error in getChats:', error)
    return []
  }
}

export async function getChat(id: string) {
  const supabase = chatReader(cookies())
  const { data } = await supabase
    .from('chats')
    .select('payload')
    .eq('id', id)
    .maybeSingle()

  return (data?.payload as Chat) ?? null
}

export async function removeChat({ id, path }: { id: string; path: string }) {
  try {
    const cookieStore = cookies()
    const supabase = createServerActionClient<Database>({
      cookies: () => cookieStore
    })
    await supabase.from('chats').delete().eq('id', id).throwOnError()

    revalidatePath('/')
    return revalidatePath(path)
  } catch (error) {
    return {
      error: 'Unauthorized'
    }
  }
}

export async function getSharedChat(id: string) {
  const supabase = chatReader(cookies())
  const { data } = await supabase
    .from('chats')
    .select('payload')
    .eq('id', id)
    .not('payload->sharePath', 'is', null)
    .maybeSingle()

  return (data?.payload as Chat) ?? null
}

export async function shareChat(chat: Chat) {
  const payload = {
    ...chat,
    sharePath: `/share/${chat.id}`
  }

  const cookieStore = cookies()
  const supabase = createServerActionClient<Database>({
    cookies: () => cookieStore
  })
  await supabase
    .from('chats')
    .update({ payload: payload as any })
    .eq('id', chat.id)
    .throwOnError()

  return payload
}
