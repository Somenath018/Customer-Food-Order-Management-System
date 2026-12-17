import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { soundEngine } from '../../../utils/audio';
import { Send, User, Store, Sparkles } from 'lucide-react';
import { formatDateTime } from '../../../utils/formatters';

export const ChatDrawer = ({ isOpen, onClose, order }) => {
  const [activeTab, setActiveTab] = useState('customer');
  const [inputText, setInputText] = useState('');

  const customerName = order?.customer_name || 'Customer';

  const [customerMessages, setCustomerMessages] = useState([]);
  const [restaurantMessages, setRestaurantMessages] = useState([]);

  const quickRepliesCustomer = [
    "I'm at the restaurant waiting for order",
    'On my way to your location',
    'I have reached your building gate',
    'Slight traffic delay, reaching in 5 mins'
  ];

  const quickRepliesRestaurant = [
    'I have arrived at the pickup counter',
    'Is the order packed and ready?',
    'Could you add extra napkins and cutlery?'
  ];

  const handleSendMessage = (textToSend) => {
    const messageContent = textToSend || inputText;
    if (!messageContent.trim()) return;

    soundEngine.playMessagePing();

    const newMsg = {
      id: `msg_${Date.now()}`,
      sender: 'rider',
      senderName: 'You',
      text: messageContent.trim(),
      time: new Date().toISOString()
    };

    if (activeTab === 'customer') {
      setCustomerMessages((prev) => [...prev, newMsg]);
    } else {
      setRestaurantMessages((prev) => [...prev, newMsg]);
    }

    setInputText('');
  };

  const activeMessages = activeTab === 'customer' ? customerMessages : restaurantMessages;
  const currentQuickReplies = activeTab === 'customer' ? quickRepliesCustomer : quickRepliesRestaurant;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Delivery Messaging" maxWidth="max-w-lg">
      <div className="flex flex-col h-[460px]">
        <div className="flex rounded-xl bg-[var(--bg-subtle)] p-1 mb-3 border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setActiveTab('customer')}
            className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              activeTab === 'customer'
                ? 'bg-[var(--brand-primary)] text-white shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Customer ({customerName})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('restaurant')}
            className={`flex-1 flex items-center justify-center space-x-2 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              activeTab === 'restaurant'
                ? 'bg-[var(--accent-teal)] text-white shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            <span>Kitchen ({order?.restaurant_name || 'Restaurant'})</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {activeMessages.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] text-center py-10">
              Send a quick update to the {activeTab === 'customer' ? 'customer' : 'restaurant kitchen'}.
            </p>
          ) : (
            activeMessages.map((msg) => (
              <div key={msg.id} className="flex flex-col items-end">
                <span className="text-[10px] text-[var(--text-muted)] mb-1 px-1 font-semibold">{msg.senderName}</span>
                <div className="max-w-[80%] rounded-2xl rounded-br-none px-3.5 py-2.5 text-xs bg-[var(--brand-primary)] text-white shadow-xs">
                  <p className="leading-relaxed">{msg.text}</p>
                  <span className="text-[9px] opacity-80 mt-1 block text-right font-mono">
                    {formatDateTime(msg.time)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="py-2.5 overflow-x-auto flex space-x-2 no-scrollbar border-t border-[var(--border-subtle)] my-1">
          {currentQuickReplies.map((reply, i) => (
            <button
              type="button"
              key={i}
              onClick={() => handleSendMessage(reply)}
              className="whitespace-nowrap px-3 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-strong)] hover:border-[var(--brand-primary)] text-[11px] text-[var(--text-primary)] transition flex items-center space-x-1 cursor-pointer"
            >
              <Sparkles className="w-2.5 h-2.5 text-[var(--brand-primary)]" />
              <span>{reply}</span>
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center space-x-2 pt-2 border-t border-[var(--border-subtle)]"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Message ${activeTab === 'customer' ? 'customer' : 'restaurant kitchen'}...`}
            className="flex-1 bg-[var(--bg-subtle)] border border-[var(--border-strong)] rounded-xl px-3.5 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:bg-white focus:outline-none focus:border-[var(--brand-primary)]"
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            aria-label="Send message"
            className="p-2.5 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] disabled:opacity-40 text-white transition shadow-xs cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </Modal>
  );
};
