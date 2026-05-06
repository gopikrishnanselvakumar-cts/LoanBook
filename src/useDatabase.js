import { useState, useEffect, useCallback } from 'react'
import { supabase } from './supabaseClient'

// ─── LOANS ───

export function useLoans(userId) {
  const [loans, setLoans] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchLoans = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    const { data, error } = await supabase
      .from('loans')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (!error && data) {
      setLoans(data.map(l => ({
        ...l,
        id: l.id,
        name: l.name,
        phone: l.phone || '',
        address: l.address || '',
        date: l.date,
        dueDate: l.due_date || '',
        amount: Number(l.amount),
        rate: Number(l.rate),
        interestType: l.interest_type,
        category: l.category || 'Personal',
        notes: l.notes || '',
        createdAt: l.created_at,
      })))
    }
    setLoading(false)
  }, [userId])

  useEffect(() => { fetchLoans() }, [fetchLoans])

  const addLoan = useCallback(async (loan) => {
    const { data, error } = await supabase
      .from('loans')
      .insert({
        name: loan.name,
        phone: loan.phone || '',
        address: loan.address || '',
        date: loan.date,
        due_date: loan.dueDate || null,
        amount: parseFloat(loan.amount),
        rate: parseFloat(loan.rate),
        interest_type: loan.interestType,
        category: loan.category || 'Personal',
        notes: loan.notes || '',
        user_id: userId,
      })
      .select()
      .single()

    if (!error && data) {
      await fetchLoans()
      return data
    }
    return null
  }, [userId, fetchLoans])

  const updateLoan = useCallback(async (id, updates) => {
    const { error } = await supabase
      .from('loans')
      .update({
        name: updates.name,
        phone: updates.phone || '',
        address: updates.address || '',
        date: updates.date,
        due_date: updates.dueDate || null,
        amount: parseFloat(updates.amount),
        rate: parseFloat(updates.rate),
        interest_type: updates.interestType,
        category: updates.category || 'Personal',
        notes: updates.notes || '',
      })
      .eq('id', id)
      .eq('user_id', userId)

    if (!error) await fetchLoans()
    return !error
  }, [userId, fetchLoans])

  const deleteLoan = useCallback(async (id) => {
    const { error } = await supabase
      .from('loans')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)

    if (!error) await fetchLoans()
    return !error
  }, [userId, fetchLoans])

  return { loans, loading, addLoan, updateLoan, deleteLoan, refetch: fetchLoans }
}

// ─── PAYMENTS ───

export function usePayments(userId) {
  const [payments, setPayments] = useState({})
  const [loading, setLoading] = useState(true)

  const fetchPayments = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })

    if (!error && data) {
      const grouped = {}
      data.forEach(p => {
        const loanId = p.loan_id
        if (!grouped[loanId]) grouped[loanId] = []
        grouped[loanId].push({
          id: p.id,
          amount: Number(p.amount),
          date: p.date,
          note: p.note || '',
          createdAt: p.created_at,
        })
      })
      setPayments(grouped)
    }
    setLoading(false)
  }, [userId])

  useEffect(() => { fetchPayments() }, [fetchPayments])

  const addPayment = useCallback(async (loanId, payment) => {
    const { data, error } = await supabase
      .from('payments')
      .insert({
        loan_id: loanId,
        amount: parseFloat(payment.amount),
        date: payment.date,
        note: payment.note || '',
        user_id: userId,
      })
      .select()
      .single()

    if (!error && data) await fetchPayments()
    return !error
  }, [userId, fetchPayments])

  const deletePayment = useCallback(async (paymentId) => {
    const { error } = await supabase
      .from('payments')
      .delete()
      .eq('id', paymentId)
      .eq('user_id', userId)

    if (!error) await fetchPayments()
    return !error
  }, [userId, fetchPayments])

  return { payments, loading, addPayment, deletePayment, refetch: fetchPayments }
}
