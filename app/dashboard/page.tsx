"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { css } from "../../styled-system/css";
import { Container } from "@/components/layout/Container";
import { Header } from "@/components/layout/Header";
import { MainContent } from "@/components/layout/MainContent";
import { MicIcon } from "@/components/ui/MicIcon";
import { InstallPWA } from "@/components/features/InstallPWA";

interface Expense {
  id: string;
  amountCents: number;
  description: string;
  paymentMethod: string;
  date: string;
}

export default function DashboardPage() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filtros
  const now = new Date();
  const [filterMonth, setFilterMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);

  // Edição Inline
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    description: "",
    amount: "",
    date: "",
    paymentMethod: ""
  });

  useEffect(() => {
    if (sessionStatus === "unauthenticated") {
      router.push("/login");
    }
  }, [sessionStatus, router]);

  useEffect(() => {
    if (sessionStatus === "authenticated") {
      fetchExpenses(filterMonth);
    }
  }, [sessionStatus, filterMonth]);

  const fetchExpenses = async (monthStr: string) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/gasto?from=${monthStr}&to=${monthStr}`);
      if (response.ok) {
        const data = await response.json();
        setExpenses(data);
      }
    } catch (error) {
      console.error("Erro ao buscar gastos:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este gasto?")) return;

    try {
      const response = await fetch(`/api/gasto/${id}`, { method: "DELETE" });
      if (response.ok) {
        setExpenses(expenses.filter((e) => e.id !== id));
      } else {
        alert("Erro ao excluir gasto");
      }
    } catch (error) {
      console.error("Erro ao deletar:", error);
    }
  };

  const handleEditClick = (expense: Expense) => {
    setEditingId(expense.id);
    const dateObj = new Date(expense.date);
    setEditForm({
      description: expense.description,
      amount: (expense.amountCents / 100).toFixed(2),
      date: dateObj.toISOString().split('T')[0],
      paymentMethod: expense.paymentMethod
    });
  };

  const handleSaveEdit = async (id: string) => {
    try {
      const amountCents = Math.round(parseFloat(editForm.amount.replace(',', '.')) * 100);
      
      const payload = {
        description: editForm.description,
        amountCents,
        date: new Date(editForm.date).toISOString(),
        paymentMethod: editForm.paymentMethod
      };

      const response = await fetch(`/api/gasto/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const updated = await response.json();
        setExpenses(expenses.map(e => e.id === id ? { ...e, ...payload, date: updated.event.date } : e));
        setEditingId(null);
      } else {
        alert("Erro ao salvar a edição.");
      }
    } catch (error) {
      console.error("Erro ao atualizar:", error);
    }
  };

  const formatCurrency = (cents: number) => {
    return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("pt-BR", { timeZone: 'UTC' });
  };

  if (sessionStatus === "loading") {
    return (
      <Container>
        <div className={css({ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' })}>
          <p>Carregando...</p>
        </div>
      </Container>
    );
  }

  const totalAmount = expenses.reduce((acc, curr) => acc + curr.amountCents, 0);

  return (
    <Container>
      <Header>
        <div className={css({ display: 'flex', alignItems: 'center', gap: '1rem' })}>
          <img src="/logo.svg" alt="Gast.ai" className={css({ width: '40px', height: '40px' })} />
          <h1 className={css({ fontSize: '1.5rem', fontWeight: 'bold' })}>Meus Gastos</h1>
        </div>
        <div className={css({ display: 'flex', alignItems: 'center', gap: '0.5rem' })}>
          <InstallPWA />
          <button
            onClick={() => router.push("/voice")}
            className={css({
              background: '#333',
              border: 'none',
              color: 'white',
              padding: '10px',
              borderRadius: '50%',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'transform 0.2s',
              '&:hover': { transform: 'scale(1.1)' }
            })}
            aria-label="Ir para Gravador de Voz"
          >
            <MicIcon recording={false} />
          </button>
        </div>
      </Header>

      <MainContent pushDown={false}>
        <div className={css({ 
          backgroundColor: '#222', 
          padding: '1.5rem', 
          borderRadius: '16px', 
          marginBottom: '2rem',
          border: '1px solid #333',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
        })}>
          <div className={css({ display: 'flex', justifyContent: 'space-between', alignItems: 'center' })}>
             <div>
                <p className={css({ color: '#888', fontSize: '0.9rem', marginBottom: '0.5rem' })}>Total do Mês</p>
                <h2 className={css({ fontSize: '2rem', fontWeight: 'bold', color: '#4ade80' })}>
                  {formatCurrency(totalAmount)}
                </h2>
             </div>
             <input 
                type="month" 
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className={css({
                  backgroundColor: '#333',
                  color: 'white',
                  border: '1px solid #444',
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  fontSize: '1rem'
                })}
             />
          </div>
        </div>

        <div className={css({ display: 'flex', flexDirection: 'column', gap: '1rem', paddingBottom: '3rem' })}>
          {loading ? (
            <p className={css({ textAlign: 'center', color: '#666', marginTop: '2rem' })}>Buscando...</p>
          ) : expenses.length === 0 ? (
            <p className={css({ textAlign: 'center', color: '#666', marginTop: '2rem' })}>
              Nenhum gasto encontrado neste período.
            </p>
          ) : (
            expenses.map((expense) => (
              <div 
                key={expense.id}
                className={css({
                  backgroundColor: '#1a1a1a',
                  padding: '1rem',
                  borderRadius: '12px',
                  border: '1px solid #333',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.5rem'
                })}
              >
                {editingId === expense.id ? (
                  // MODO EDIÇÃO
                  <div className={css({ display: 'flex', flexDirection: 'column', gap: '0.8rem' })}>
                    <input 
                      value={editForm.description} 
                      onChange={e => setEditForm({...editForm, description: e.target.value})}
                      placeholder="Descrição"
                      className={css({ background: '#000', color: '#fff', padding: '8px', borderRadius: '6px', border: '1px solid #444' })}
                    />
                    <div className={css({ display: 'flex', gap: '0.5rem' })}>
                       <input 
                        type="number" step="0.01"
                        value={editForm.amount} 
                        onChange={e => setEditForm({...editForm, amount: e.target.value})}
                        placeholder="Valor (R$)"
                        className={css({ flex: 1, background: '#000', color: '#fff', padding: '8px', borderRadius: '6px', border: '1px solid #444' })}
                      />
                      <select
                        value={editForm.paymentMethod}
                        onChange={e => setEditForm({...editForm, paymentMethod: e.target.value})}
                        className={css({ flex: 1, background: '#000', color: '#fff', padding: '8px', borderRadius: '6px', border: '1px solid #444' })}
                      >
                        <option value="Crédito">Crédito</option>
                        <option value="Débito">Débito</option>
                        <option value="Pix">Pix</option>
                        <option value="Dinheiro">Dinheiro</option>
                      </select>
                    </div>
                    <input 
                      type="date"
                      value={editForm.date}
                      onChange={e => setEditForm({...editForm, date: e.target.value})}
                      className={css({ background: '#000', color: '#fff', padding: '8px', borderRadius: '6px', border: '1px solid #444' })}
                    />
                    <div className={css({ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '0.5rem' })}>
                       <button onClick={() => setEditingId(null)} className={css({ padding: '6px 12px', background: '#333', color: '#fff', borderRadius: '6px' })}>Cancelar</button>
                       <button onClick={() => handleSaveEdit(expense.id)} className={css({ padding: '6px 12px', background: '#007aff', color: '#fff', borderRadius: '6px' })}>Salvar</button>
                    </div>
                  </div>
                ) : (
                  // MODO VISUALIZAÇÃO
                  <div className={css({ display: 'flex', justifyContent: 'space-between', alignItems: 'center' })}>
                    <div>
                      <h3 className={css({ fontWeight: 'bold', fontSize: '1.1rem' })}>{expense.description}</h3>
                      <p className={css({ color: '#888', fontSize: '0.8rem', marginTop: '0.2rem' })}>
                        {formatDate(expense.date)} • {expense.paymentMethod}
                      </p>
                    </div>
                    <div className={css({ display: 'flex', alignItems: 'center', gap: '1rem' })}>
                      <span className={css({ fontWeight: 'bold', color: '#fff', fontSize: '1.1rem' })}>
                        {formatCurrency(expense.amountCents)}
                      </span>
                      <div className={css({ display: 'flex', gap: '0.5rem' })}>
                        <button
                          onClick={() => handleEditClick(expense)}
                          className={css({
                            background: 'none',
                            border: 'none',
                            color: '#007aff',
                            cursor: 'pointer',
                            padding: '5px'
                          })}
                          aria-label="Editar gasto"
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                        </button>
                        <button
                          onClick={() => handleDelete(expense.id)}
                          className={css({
                            background: 'none',
                            border: 'none',
                            color: '#ef4444',
                            cursor: 'pointer',
                            padding: '5px'
                          })}
                          aria-label="Excluir gasto"
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </MainContent>
    </Container>
  );
}
