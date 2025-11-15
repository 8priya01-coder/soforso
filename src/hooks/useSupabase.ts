import { useEffect, useState } from 'react'
import { supabase } from '../config/supabase'

// Generic hook for fetching data from Supabase
export const useSupabaseQuery = <T,>(table: string, filters?: Record<string, any>) => {
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        let query = supabase.from(table).select('*')
        
        // Apply filters if provided
        if (filters) {
          Object.entries(filters).forEach(([key, value]) => {
            query = query.eq(key, value)
          })
        }
        
        const { data, error } = await query
        
        if (error) throw error
        
        setData(data as T[])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [table])

  return { data, loading, error }
}

// Hook for inserting data into Supabase
export const useSupabaseInsert = <T,>(table: string) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const insert = async (data: Partial<T>): Promise<T | null> => {
    try {
      setLoading(true)
      const { data: insertedData, error } = await supabase
        .from(table)
        .insert(data)
        .select()
        .single()
      
      if (error) throw error
      
      return insertedData as T
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred')
      return null
    } finally {
      setLoading(false)
    }
  }

  return { insert, loading, error }
}

// Hook for updating data in Supabase
export const useSupabaseUpdate = <T,>(table: string) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const update = async (id: string, data: Partial<T>): Promise<T | null> => {
    try {
      setLoading(true)
      const { data: updatedData, error } = await supabase
        .from(table)
        .update(data)
        .eq('id', id)
        .select()
        .single()
      
      if (error) throw error
      
      return updatedData as T
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred')
      return null
    } finally {
      setLoading(false)
    }
  }

  return { update, loading, error }
}

// Hook for deleting data from Supabase
export const useSupabaseDelete = (table: string) => {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const remove = async (id: string): Promise<boolean> => {
    try {
      setLoading(true)
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', id)
      
      if (error) throw error
      
      return true
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred')
      return false
    } finally {
      setLoading(false)
    }
  }

  return { remove, loading, error }
}