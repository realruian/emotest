'use server'

import { createClient } from '@/lib/supabase/server'

/**
 * 清除当前用户所有聊天消息。记忆档案（memories 表）不受影响——
 * 「忘记我们说过的话」≠「忘记你这个人」。
 */
export async function clearAllMessages() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase
    .from('messages')
    .delete()
    .eq('user_id', user.id)

  if (error) {
    console.error('[clearAllMessages] 失败:', error)
    throw new Error(error.message)
  }
}
