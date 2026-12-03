import { Volume2, VolumeX, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { BOARD_THEMES, PIECE_SETS, useSettingStore } from '@/store/settingStore';

export default function SettingsModal({ open, onClose }) {
  const settings = useSettingStore((s) => s.settings);
  const updateSettings = useSettingStore((s) => s.updateSettings);

  if (!open) return null;

  const handleThemeSelect = async (theme) => {
    const ok = await updateSettings({
      boardColorName: theme.name,
      lightSquareColor: theme.light,
      darkSquareColor: theme.dark,
    });
    if (ok) toast.success(`Board theme set to ${theme.name}`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="bg-[#262421] border border-[#3d3a35] rounded-xl max-w-md w-full p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold">Board & Audio Preferences</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-[#bababa] hover:text-white hover:bg-[#211f1c]"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5">
          {/* Sound Toggle */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-[#211f1c] border border-[#312e2b]">
            <div className="flex items-center gap-2.5">
              {settings.sound ? (
                <Volume2 className="w-5 h-5 text-[#81b64c]" />
              ) : (
                <VolumeX className="w-5 h-5 text-[#bababa]" />
              )}
              <div>
                <p className="text-sm font-semibold">Move & Game Sounds</p>
                <p className="text-xs text-[#bababa]">Audio cues for moves, captures, and checks</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateSettings({ sound: !settings.sound })}
              className={`px-3 py-1 rounded-md text-xs font-bold uppercase ${
                settings.sound ? 'bg-[#81b64c] text-[#161512]' : 'bg-[#312e2b] text-[#bababa]'
              }`}
            >
              {settings.sound ? 'On' : 'Off'}
            </button>
          </div>

          {/* Board Theme */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#bababa] mb-2">
              Board Theme
            </p>
            <div className="grid grid-cols-2 gap-2">
              {BOARD_THEMES.map((theme) => {
                const active = settings.boardColorName === theme.name;
                return (
                  <button
                    key={theme.name}
                    type="button"
                    onClick={() => handleThemeSelect(theme)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-left transition ${
                      active
                        ? 'border-[#81b64c] bg-[#81b64c]/15'
                        : 'border-[#312e2b] bg-[#211f1c] hover:border-[#3d3a35]'
                    }`}
                  >
                    <div className="grid grid-cols-2 w-7 h-7 rounded overflow-hidden shrink-0 border border-black/30">
                      <span style={{ backgroundColor: theme.light }} />
                      <span style={{ backgroundColor: theme.dark }} />
                      <span style={{ backgroundColor: theme.dark }} />
                      <span style={{ backgroundColor: theme.light }} />
                    </div>
                    <span className="text-xs font-medium">{theme.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Piece Set */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#bababa] mb-2">
              Piece Style
            </p>
            <div className="grid grid-cols-3 gap-2">
              {PIECE_SETS.map((setItem) => {
                const active = settings.pieceType === setItem.id;
                return (
                  <button
                    key={setItem.id}
                    type="button"
                    onClick={() => updateSettings({ pieceType: setItem.id })}
                    className={`px-2.5 py-2 rounded-lg border text-xs font-medium transition ${
                      active
                        ? 'border-[#81b64c] bg-[#81b64c]/20 text-white'
                        : 'border-[#312e2b] bg-[#211f1c] text-[#bababa] hover:text-white'
                    }`}
                  >
                    {setItem.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
