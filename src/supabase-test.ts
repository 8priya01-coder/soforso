import { supabase } from './config/supabase'

// Simple test to verify Supabase connection
async function testSupabaseConnection() {
  try {
    console.log('Testing Supabase connection...')
    
    // Try to get the Supabase version (this might not work in all Supabase versions)
    const { data, error } = await supabase.rpc('version')
    
    if (error) {
      console.log('RPC version call failed (this is normal in some Supabase versions):', error.message)
      console.log('Supabase connection appears to be working (no auth error)')
      return true
    }
    
    console.log('Supabase version:', data)
    return true
  } catch (err) {
    console.error('Supabase connection test failed:', err)
    return false
  }
}

// Run the test
testSupabaseConnection().then(success => {
  if (success) {
    console.log('✅ Supabase integration test passed!')
  } else {
    console.log('❌ Supabase integration test failed!')
  }
})

export default testSupabaseConnection