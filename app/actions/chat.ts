'use server'

import { getAuthUser } from '@/lib/supabase/server'

/**
 * 清除当前用户在某个角色下的聊天消息。记忆档案（memories 表）不受影响——
 * 「忘记我们说过的话」≠「忘记你这个人」。
 */
export async function clearAllMessages(characterId: string) {
  const { supabase, user } = await getAuthUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase
    .from('messages')
    .delete()
    .eq('user_id', user.id)
    .eq('character_id', characterId)

  if (error) {
    console.error('[clearAllMessages] 失败:', error)
    throw new Error(error.message)
  }

  const { error: jobError } = await supabase
    .from('chat_generation_jobs')
    .delete()
    .eq('user_id', user.id)
    .eq('character_id', characterId)

  if (jobError && !jobError.message.includes('chat_generation_jobs')) {
    console.error('[clearAllMessages] 清理生成任务失败:', jobError)
  }
}
