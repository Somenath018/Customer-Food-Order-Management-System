import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Phone, PhoneOff, Mic, MicOff, Volume2, VolumeX, ExternalLink } from 'lucide-react';
import { formatPhone } from '../../../utils/formatters';

export const CallModal = ({ isOpen, onClose, contactName, contactRole, phone }) => {
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(true);

  useEffect(() => {
    let timer = null;
    if (isOpen) {
      setCallDuration(0);
      timer = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleOpenDialer = () => {
    if (phone) {
      window.location.href = `tel:${phone}`;
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Contact Call (Simulated)" maxWidth="max-w-sm">
      <div className="flex flex-col items-center justify-center py-6 space-y-5 text-center">
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-[var(--brand-primary)] flex items-center justify-center text-white text-3xl font-black shadow-md border-4 border-[var(--brand-soft)]">
            {contactName ? contactName.charAt(0) : 'C'}
          </div>
          <span className="absolute bottom-0 right-1 w-6 h-6 rounded-full bg-[var(--accent-teal)] border-2 border-white flex items-center justify-center text-white">
            <Phone className="w-3 h-3" />
          </span>
        </div>

        <div>
          <h3 className="text-lg font-black text-[var(--text-primary)]">{contactName || 'Customer'}</h3>
          <p className="text-xs text-[var(--brand-primary)] font-bold">{contactRole || 'Recipient'}</p>
          <p className="text-xs text-[var(--text-secondary)] mt-1 font-mono">{phone ? formatPhone(phone) : 'No phone available'}</p>
          <div className="text-sm font-mono font-bold text-[var(--accent-teal-text)] mt-2 bg-[var(--accent-teal-soft)] px-3 py-0.5 rounded-full inline-block border border-teal-200">
            {formatTimer(callDuration)}
          </div>
        </div>

        <div className="flex items-center justify-center space-x-4 pt-2">
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            aria-label={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            className={`p-3 rounded-2xl border transition cursor-pointer ${
              isMuted
                ? 'bg-rose-50 border-rose-300 text-rose-700'
                : 'bg-[var(--bg-subtle)] border-[var(--border-strong)] text-[var(--text-primary)]'
            }`}
          >
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={() => setIsSpeaker(!isSpeaker)}
            aria-label={isSpeaker ? 'Disable speaker' : 'Enable speaker'}
            className={`p-3 rounded-2xl border transition cursor-pointer ${
              isSpeaker
                ? 'bg-[var(--brand-soft)] border-[var(--brand-border)] text-[var(--brand-primary)]'
                : 'bg-[var(--bg-subtle)] border-[var(--border-strong)] text-[var(--text-primary)]'
            }`}
          >
            {isSpeaker ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>

          {phone && (
            <button
              type="button"
              onClick={handleOpenDialer}
              title="Open native phone dialer"
              aria-label="Open native phone dialer"
              className="p-3 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-strong)] text-[var(--accent-teal)] hover:bg-teal-50 transition cursor-pointer"
            >
              <ExternalLink className="w-5 h-5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold text-sm transition shadow-sm cursor-pointer"
        >
          <PhoneOff className="w-4 h-4" />
          <span>End Call</span>
        </button>
      </div>
    </Modal>
  );
};
