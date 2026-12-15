import React, { useState } from 'react';
import {
  CreditCard,
  Smartphone,
  Building2,
  CheckCircle2,
  Receipt,
  ShieldCheck,
  Download,
  Lock,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { COURSES, CURRENT_STUDENT } from '../data/mockData';
import { apiRequest } from '../lib/api';

export default function Payments({ currentUser }) {
  const [selectedMethod, setSelectedMethod] = useState('card');
  const [selectedCourseId, setSelectedCourseId] = useState('ngn-ai-301');
  const [processing, setProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [lastTxId, setLastTxId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const selectedCourse = COURSES.find((c) => c.id === selectedCourseId) || COURSES[0];
  const activeUser = currentUser || CURRENT_STUDENT;

  const handleCheckout = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setErrorMsg('');
    try {
      const res = await apiRequest('/payments/process', {
        method: 'POST',
        body: JSON.stringify({
          courseId: selectedCourse.id,
          amount: selectedCourse.price,
          paymentMethod: selectedMethod,
        }),
      });
      setLastTxId(res.transactionId || res.invoiceId);
      setPaymentSuccess(true);
    } catch (err) {
      setErrorMsg(err.message || 'Payment authorization failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadInvoice = () => {
    const content = [
      `NEXT GENERATION NETWORK TRAINING CENTRE (NGNTC)`,
      `OFFICIAL TAX INVOICE & PAYMENT RECEIPT`,
      `================================================`,
      `Transaction Reference: ${lastTxId}`,
      `Student Name: ${activeUser.name} (${activeUser.id})`,
      `Student Email: ${activeUser.email}`,
      `Course Track: ${selectedCourse.code} - ${selectedCourse.title}`,
      `Amount Paid: ${selectedCourse.price} USD`,
      `Payment Method: ${selectedMethod.toUpperCase()}`,
      `Date: ${new Date().toISOString().slice(0, 10)}`,
      `Status: CONFIRMED`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NGNTC-Invoice-${lastTxId}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-800 text-cyan-400 text-xs font-mono mb-2">
            <Lock className="w-3.5 h-3.5" />
            <span>PCI-DSS Level 1 &amp; ISO 27001 Gateway</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Tuition &amp; Payment Options
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm max-w-2xl mt-1">
            Choose credit card, mobile financial services (bKash/Nagad/SSLCommerz), PayPal, or corporate purchase order.
          </p>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-emerald-400">
          <ShieldCheck className="w-4 h-4" />
          <span>SSL 256-Bit Encrypted</span>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {paymentSuccess ? (
        <div className="p-8 rounded-2xl bg-slate-900 border border-emerald-800/80 max-w-2xl mx-auto space-y-6">
          <div className="text-center space-y-3">
            <div className="inline-flex p-3 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-800 shadow-xl shadow-emerald-950/60">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-bold text-white">Payment Confirmed!</h2>
            <p className="text-xs sm:text-sm text-slate-300">
              Your enrollment in <strong>{selectedCourse.title}</strong> is active and all lab resources are unlocked. Receipt sent to {activeUser.email}.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 space-y-3 font-mono text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Transaction Reference:</span>
              <span className="text-cyan-400 font-bold">{lastTxId}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Student ID:</span>
              <span className="text-white">{activeUser.id}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Enrolled Course:</span>
              <span className="text-white truncate max-w-xs">{selectedCourse.title}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Amount Paid:</span>
              <span className="text-emerald-400 font-bold text-sm">{selectedCourse.price} USD</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Payment Gateway:</span>
              <span className="text-slate-200 uppercase">{selectedMethod} Encrypted Rail</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={handleDownloadInvoice}
              className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-cyan-400" />
              <span>Download Tax Invoice</span>
            </button>
            <button
              onClick={() => setPaymentSuccess(false)}
              className="flex-1 py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>Back to Payment Portal</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
              <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-white">
                Step 1: Choose Payment Method
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedMethod('card')}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedMethod === 'card'
                      ? 'bg-cyan-950/70 border-cyan-500 text-cyan-300 shadow-md shadow-cyan-950'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <CreditCard className="w-5 h-5 mb-2 text-cyan-400" />
                  <div className="text-xs font-bold text-white">Credit / Debit</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Visa, MC, Amex</div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMethod('mfs')}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedMethod === 'mfs'
                      ? 'bg-cyan-950/70 border-cyan-500 text-cyan-300 shadow-md shadow-cyan-950'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Smartphone className="w-5 h-5 mb-2 text-rose-400" />
                  <div className="text-xs font-bold text-white">MFS / Local</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">bKash, Nagad</div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMethod('paypal')}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedMethod === 'paypal'
                      ? 'bg-cyan-950/70 border-cyan-500 text-cyan-300 shadow-md shadow-cyan-950'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Receipt className="w-5 h-5 mb-2 text-blue-400" />
                  <div className="text-xs font-bold text-white">PayPal / Global</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Instant Checkout</div>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMethod('corp')}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    selectedMethod === 'corp'
                      ? 'bg-cyan-950/70 border-cyan-500 text-cyan-300 shadow-md shadow-cyan-950'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <Building2 className="w-5 h-5 mb-2 text-emerald-400" />
                  <div className="text-xs font-bold text-white">Corporate PO</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Institutional Invoice</div>
                </button>
              </div>

              <form onSubmit={handleCheckout} className="space-y-4 pt-4 border-t border-slate-800 text-xs">
                {selectedMethod === 'card' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-slate-400 mb-1 font-mono">Cardholder Name</label>
                      <input
                        type="text"
                        defaultValue={activeUser.name}
                        required
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1 font-mono">Card Number (Tokenized)</label>
                      <input
                        type="text"
                        defaultValue="•••• •••• •••• 4242"
                        required
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-400 mb-1 font-mono">Expiry Date</label>
                        <input
                          type="text"
                          defaultValue="12/28"
                          required
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 mb-1 font-mono">CVC / CVV</label>
                        <input
                          type="password"
                          defaultValue="982"
                          required
                          className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {selectedMethod === 'mfs' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-slate-400 mb-1 font-mono">MFS Provider</label>
                      <select className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500">
                        <option>bKash Merchant Direct</option>
                        <option>Nagad Enterprise</option>
                        <option>Rocket Wallet</option>
                        <option>SSLCommerz Multi-Bank Gateway</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1 font-mono">Registered Mobile Number</label>
                      <input
                        type="tel"
                        defaultValue="+880 1700-000000"
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                      />
                    </div>
                  </div>
                )}

                {selectedMethod === 'paypal' && (
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-2">
                    <p className="text-slate-300">
                      Authorizes payment via PayPal Express Enterprise Checkout.
                    </p>
                  </div>
                )}

                {selectedMethod === 'corp' && (
                  <div className="space-y-4">
                    <div>
                      <label className="block text-slate-400 mb-1 font-mono">Company / Enterprise Name</label>
                      <input
                        type="text"
                        defaultValue="Telecom Systems Global Inc."
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-400 mb-1 font-mono">Purchase Order (PO) Number</label>
                      <input
                        type="text"
                        defaultValue="PO-2026-ENG-998"
                        className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500 font-mono"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={processing}
                  className="w-full mt-4 py-3.5 px-6 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold text-sm tracking-wide shadow-xl shadow-cyan-500/25 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{processing ? 'Settling Payment...' : `Pay ${selectedCourse.price} USD & Activate Track`}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>

          <div className="space-y-4">
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
                Enrollment Order Summary
              </h3>

              <div>
                <label className="block text-xs font-mono text-slate-400 mb-1">Select Track:</label>
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-500"
                >
                  {COURSES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code}: {c.title} ({c.price})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800 text-xs font-mono">
                <div className="flex justify-between text-slate-400">
                  <span>Tuition Fee:</span>
                  <span className="text-white font-bold">{selectedCourse.price}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Live Sandbox Labs:</span>
                  <span className="text-emerald-400 font-bold">Included</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Certification Exam Attempt:</span>
                  <span className="text-emerald-400 font-bold">2 Attempts</span>
                </div>
                <div className="pt-2 border-t border-slate-800 flex justify-between text-sm font-bold text-white">
                  <span>Total Due:</span>
                  <span className="text-cyan-400">{selectedCourse.price} USD</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
