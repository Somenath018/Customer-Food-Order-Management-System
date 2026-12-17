import React, { useState, useEffect, useRef } from 'react';
import { generateWaypoints } from '../../../utils/locationSimulator';
import { deliveryApi } from '../../../api/deliveryApi';
import { useSocket } from '../../../context/SocketContext';
import { Play, Pause, RotateCcw, Activity } from 'lucide-react';

export const GpsSimulator = ({
  orderId,
  currentCoords,
  targetCoords,
  onLocationUpdate,
  activeStage
}) => {
  const { socket } = useSocket();
  const [isSimulating, setIsSimulating] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [stepIndex, setStepIndex] = useState(0);

  const waypointsRef = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => {
    if (currentCoords?.lat && targetCoords?.lat) {
      waypointsRef.current = generateWaypoints(currentCoords, targetCoords, 30);
      setStepIndex(0);
    }
  }, [targetCoords?.lat, targetCoords?.lng, activeStage]);

  useEffect(() => {
    if (!isSimulating) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    const intervalMs = Math.max(250, Math.floor(1200 / speedMultiplier));

    timerRef.current = setInterval(async () => {
      setStepIndex((prevIndex) => {
        const nextIndex = prevIndex + 1;
        if (nextIndex >= waypointsRef.current.length) {
          setIsSimulating(false);
          clearInterval(timerRef.current);
          return prevIndex;
        }

        const point = waypointsRef.current[nextIndex];
        if (point) {
          onLocationUpdate(point);

          if (orderId) {
            deliveryApi.updateLocation(orderId, point.lat, point.lng).catch(() => {});

            if (socket) {
              socket.emit('driver:location_ping', {
                orderId,
                lat: point.lat,
                lng: point.lng
              });
            }
          }
        }
        return nextIndex;
      });
    }, intervalMs);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isSimulating, speedMultiplier, orderId, onLocationUpdate, socket]);

  const toggleSimulation = () => {
    setIsSimulating((prev) => !prev);
  };

  const resetSimulation = () => {
    setIsSimulating(false);
    setStepIndex(0);
    if (waypointsRef.current.length > 0) {
      onLocationUpdate(waypointsRef.current[0]);
    }
  };

  return (
    <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-3 sm:p-4 shadow-xs flex items-center justify-between gap-3 text-xs">
      <div className="flex items-center space-x-2.5">
        <div
          className={`p-2 rounded-xl border ${
            isSimulating
              ? 'bg-[var(--brand-soft)] text-[var(--brand-primary)] border-[var(--brand-border)]'
              : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
          }`}
        >
          <Activity className="w-4 h-4" />
        </div>
        <div>
          <h5 className="font-bold text-[var(--text-primary)] flex items-center space-x-1.5">
            <span>GPS Auto-Navigation (Demo)</span>
          </h5>
          <p className="text-[11px] text-[var(--text-secondary)]">
            {isSimulating
              ? `Streaming simulated coords step ${stepIndex}/${waypointsRef.current.length || 30}`
              : 'Simulate rider movement to destination'}
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-1.5">
        <button
          type="button"
          onClick={() => setSpeedMultiplier((prev) => (prev === 1 ? 2 : prev === 2 ? 4 : 1))}
          className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:bg-stone-200 border border-[var(--border-strong)] font-mono text-[11px] cursor-pointer"
        >
          {speedMultiplier}x
        </button>

        <button
          type="button"
          onClick={resetSimulation}
          title="Reset route"
          aria-label="Reset route"
          className="p-1.5 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-strong)] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={toggleSimulation}
          className={`flex items-center space-x-1 px-3 py-1.5 rounded-xl font-bold transition shadow-xs cursor-pointer ${
            isSimulating
              ? 'bg-amber-600 hover:bg-amber-700 text-white'
              : 'bg-[var(--brand-primary)] hover:bg-[var(--brand-hover)] text-white'
          }`}
        >
          {isSimulating ? (
            <>
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" />
              <span>Simulate</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
