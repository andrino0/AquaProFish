import { useState } from 'react';
import { supabase } from './lib/supabase.js';

const APP_URL = 'https://andrino0.github.io/AquaProFish/';
const APP_VERSION = import.meta.env.VITE_APP_VERSION || '2.1.1';

export default function Auth() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError(''); setMessage('');
    try {
      if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { display_name: name.trim() },
            emailRedirectTo: APP_URL
          }
        });
        if (authError) throw authError;
        if (data.session) setMessage('Cadastro realizado! Entrando na sua conta...');
        else setMessage('Cadastro iniciado! Confira seu e-mail para confirmar a conta.');
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
      }
    } catch (err) {
      setError(err.message || 'Não foi possível concluir. Tente novamente.');
    } finally { setBusy(false); }
  }

  async function resendConfirmation() {
    if (!email.trim()) { setError('Digite o mesmo e-mail usado no cadastro.'); return; }
    setBusy(true); setError(''); setMessage('');
    const { error: authError } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: { emailRedirectTo: APP_URL }
    });
    if (authError) setError(authError.message);
    else setMessage('Se a conta ainda precisar de confirmação, enviaremos um novo e-mail. Confira também o spam.');
    setBusy(false);
  }

  async function resetPassword() {
    if (!email.trim()) { setError('Digite seu e-mail primeiro.'); return; }
    setBusy(true); setError(''); setMessage('');
    const { error: authError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: APP_URL
    });
    if (authError) setError(authError.message);
    else setMessage('Se esse e-mail estiver cadastrado, você receberá instruções para redefinir a senha.');
    setBusy(false);
  }

  return <main className="auth-screen">
    <section className="auth-card">
      <div className="auth-brand" style={{justifyContent:'center',gap:14}}>
        <img className="auth-logo" src={`${import.meta.env.BASE_URL}aquaprofish-logo-original.png`} alt="Logomarca AquaProFish" style={{width:'100%',maxWidth:170,height:90,objectFit:'contain',flex:'0 1 170px'}} />
        <div style={{flex:'0 0 auto',textAlign:'left'}}>
          <strong style={{fontSize:32,lineHeight:1.12,letterSpacing:"0.1px"}}>AquaPro<span>Fish</span></strong>
          <small>GESTÃO • CRIAÇÃO • COMUNIDADE</small>
        </div>
      </div>
      <div className="auth-heading"><span className="eyebrow">SEU MUNDO AQUÁTICO</span><h1>{mode === 'signup' ? 'Crie sua conta' : 'Bem-vindo de volta'}</h1><p>{mode === 'signup' ? 'Cadastre-se gratuitamente para começar.' : 'Entre para acessar seus aquários e sua comunidade.'}</p></div>
      <form onSubmit={submit} className="auth-form">
        {mode === 'signup' && <label className="field"><span>Como devemos te chamar?</span><input value={name} onChange={e=>setName(e.target.value)} placeholder="Seu nome" required maxLength={80}/></label>}
        <label className="field"><span>E-mail</span><input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="voce@exemplo.com" required/></label>
        <label className="field"><span>Senha</span><div style={{position:'relative',display:'flex',alignItems:'center'}}><input type={showPassword ? 'text' : 'password'} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Mínimo de 6 caracteres" minLength={6} required style={{paddingRight:48}}/><button type="button" onClick={()=>setShowPassword(value=>!value)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} title={showPassword ? 'Ocultar senha' : 'Mostrar senha'} style={{position:'absolute',right:8,top:'50%',transform:'translateY(-50%)',border:0,background:'transparent',color:'#8daabc',padding:7,display:'grid',placeItems:'center'}}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{showPassword ? <><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5 0 9 7 9 7a15.7 15.7 0 0 1-3.1 3.7"/><path d="M6.2 6.2C3.8 7.8 3 12 3 12s4 7 9 7a9.8 9.8 0 0 0 3-.5"/></> : <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></>}</svg></button></div></label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        {message && <p className="auth-message" role="status">{message}</p>}
        <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? 'Aguarde...' : mode === 'signup' ? 'Criar minha conta' : 'Entrar'}</button>
      </form>
      {mode === 'login' && <>
        <button className="auth-link" type="button" onClick={resetPassword} disabled={busy}>Esqueci minha senha</button>
        <button className="auth-link" type="button" onClick={resendConfirmation} disabled={busy}>Reenviar e-mail de confirmação</button>
      </>}
      <div className="auth-switch">{mode === 'signup' ? 'Já tem uma conta?' : 'Ainda não tem uma conta?'} <button type="button" onClick={()=>{setMode(mode==='signup'?'login':'signup');setError('');setMessage('');}}>{mode === 'signup' ? 'Entrar' : 'Criar conta'}</button></div>
      <div style={{textAlign:'center'}}>
        <a href="https://github.com/andrino0/AquaProFish/releases/download/apk-latest/AquaProFish.apk" className="app-download-alternative" style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:2}}>
          <span style={{display:'block'}}>Baixe o APP aqui!!!</span>
          <small style={{display:'block',marginTop:2,fontSize:10,lineHeight:1.2,opacity:0.82,fontWeight:400}}>Versão {APP_VERSION}</small>
        </a>
      </div>
      <p className="auth-foot">Sua conta é protegida pelo Supabase. Nunca compartilhe sua senha.</p>
    </section>
  </main>;
}
