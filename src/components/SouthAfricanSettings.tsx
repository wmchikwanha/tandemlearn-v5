import { useAccessibility } from '@/contexts/AccessibilityContext';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Wifi, Zap, Battery, Signal, Hand } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SIGN_PROVIDER, SIGN_PROVIDER_CONFIG, type SignProvider } from '@/utils/signLanguageConfig';
import { useEffect, useState } from 'react';

const SIGN_PROVIDER_STORAGE_KEY = 'tandemlearn.sign-provider';

const PROVIDER_OPTIONS: Array<{ value: SignProvider; label: string; hint: string; disabled?: boolean }> = [
  { value: 'local', label: 'Local Signs (keywords)', hint: 'Static SVG signs for ~20 classroom keywords. Lowest data.' },
  { value: 'asl-bridge', label: 'ASL Bridge (placeholder)', hint: 'American Sign Language video clips with fingerspelled fallback. Bridges every spoken word.' },
  { value: 'signvrse', label: 'SignVrse (Zimbabwean SL)', hint: 'Coming soon — pending funder for Zimbabwean Sign Language.', disabled: true },
];

export const SouthAfricanSettings = () => {
  const { 
    dataSaver, setDataSaver, 
    loadSheddingMode, setLoadSheddingMode,
    batteryLevel, isLowBattery 
  } = useAccessibility();

  const [signProvider, setSignProvider] = useState<SignProvider>(() => {
    if (typeof window === 'undefined') return SIGN_PROVIDER;
    const stored = window.localStorage.getItem(SIGN_PROVIDER_STORAGE_KEY) as SignProvider | null;
    return (stored && PROVIDER_OPTIONS.some((p) => p.value === stored)) ? stored : SIGN_PROVIDER;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(SIGN_PROVIDER_STORAGE_KEY, signProvider);
    }
  }, [signProvider]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Signal className="h-5 w-5 text-primary" />
          Connectivity & Power
        </CardTitle>
        <CardDescription>
          Optimise for low data, slow networks, and load shedding
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Sign Language Provider */}
        <div className="space-y-2">
          <Label htmlFor="sign-provider" className="flex items-center gap-2 text-sm font-medium">
            <Hand className="h-4 w-4 text-primary" />
            Sign Language Provider
          </Label>
          <Select value={signProvider} onValueChange={(v) => setSignProvider(v as SignProvider)}>
            <SelectTrigger id="sign-provider">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PROVIDER_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}{opt.disabled ? ' — coming soon' : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            {PROVIDER_OPTIONS.find((p) => p.value === signProvider)?.hint}
            {' '}Active build provider: <strong>{SIGN_PROVIDER_CONFIG[SIGN_PROVIDER].name}</strong>.
          </p>
        </div>

        {/* Data Saver */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="data-saver" className="flex items-center gap-2 text-sm font-medium">
              <Wifi className="h-4 w-4 text-primary" />
              Data Saver Mode
            </Label>
            <p className="text-xs text-muted-foreground">
              Reduces animations, compresses content, and minimises data usage. 
              Ideal for prepaid mobile data.
            </p>
          </div>
          <Switch
            id="data-saver"
            checked={dataSaver}
            onCheckedChange={setDataSaver}
          />
        </div>

        {/* Load Shedding Mode */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="load-shedding" className="flex items-center gap-2 text-sm font-medium">
              <Zap className="h-4 w-4 text-warning" />
              Load Shedding Mode
            </Label>
            <p className="text-xs text-muted-foreground">
              Aggressive caching, reduced screen brightness hints, and minimal background activity. 
              Content pre-cached for offline use.
            </p>
          </div>
          <Switch
            id="load-shedding"
            checked={loadSheddingMode}
            onCheckedChange={setLoadSheddingMode}
          />
        </div>

        {/* Battery Status */}
        {batteryLevel !== null && (
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
            <Battery className={`h-5 w-5 ${isLowBattery ? 'text-destructive' : 'text-success'}`} />
            <div>
              <p className="text-sm font-medium">Battery: {batteryLevel}%</p>
              <p className="text-xs text-muted-foreground">
                {isLowBattery 
                  ? 'Low battery — power saving recommended' 
                  : batteryLevel <= 50 
                    ? 'Moderate — consider enabling power saver before load shedding'
                    : 'Good battery level'}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
