param([switch]$TestAudio)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.Speech
$culture = [Globalization.CultureInfo]::GetCultureInfo('en-US')
$recognizers = [System.Speech.Recognition.SpeechRecognitionEngine]::InstalledRecognizers()
$chosen = ($recognizers | Where-Object { $_.Culture.Name -eq 'en-US' } | Select-Object -First 1)
if ($null -eq $chosen) { $chosen = $recognizers | Where-Object { $_.Culture.TwoLetterISOLanguageName -eq 'en' } | Select-Object -First 1 }
if ($null -eq $chosen) { $chosen = $recognizers | Select-Object -First 1 }
$engine = if ($null -ne $chosen) {
    [System.Speech.Recognition.SpeechRecognitionEngine]::new($chosen)
} else {
    [System.Speech.Recognition.SpeechRecognitionEngine]::new($culture)
}
$spec = Get-Content -Raw (Join-Path $PSScriptRoot 'wake.json') | ConvertFrom-Json
$phrases = [Collections.Generic.List[string]]::new()
foreach ($prefix in $spec.wake) { $phrases.Add($prefix) }
foreach ($cmd in $spec.commands.PSObject.Properties.Value) {
    foreach ($phrase in $cmd) {
        $phrases.Add($phrase)
        foreach ($prefix in $spec.wake) { $phrases.Add("$prefix $phrase") }
    }
}
$grammar = [System.Speech.Recognition.GrammarBuilder]::new()
$grammar.Culture = if ($null -ne $chosen) { $chosen.Culture } else { $culture }
$grammar.Append([System.Speech.Recognition.Choices]::new($phrases.ToArray()))
$engine.LoadGrammar([System.Speech.Recognition.Grammar]::new($grammar))
$engine.InitialSilenceTimeout = [TimeSpan]::Zero
$engine.EndSilenceTimeout = [TimeSpan]::FromMilliseconds(320)
$engine.EndSilenceTimeoutAmbiguous = [TimeSpan]::FromMilliseconds(380)
try {
    if ($TestAudio) {
        $voice = [System.Speech.Synthesis.SpeechSynthesizer]::new()
        foreach ($text in 'hey mitra', 'hey mitra open notepad', 'open calculator', 'stop') {
            $stream = [IO.MemoryStream]::new()
            $voice.SetOutputToWaveStream($stream)
            $voice.Speak($text)
            $voice.SetOutputToNull()
            $stream.Position = 0
            $engine.SetInputToWaveStream($stream)
            $r = $engine.Recognize()
            Write-Output "$text => $($r.Text) $($r.Confidence)"
            $engine.SetInputToNull()
            $stream.Dispose()
        }
        $voice.Dispose()
        exit
    }
    $engine.SetInputToDefaultAudioDevice()
    $null = Register-ObjectEvent -InputObject $engine -EventName SpeechRecognized -SourceIdentifier WakeRec
    $null = Register-ObjectEvent -InputObject $engine -EventName RecognizeCompleted -SourceIdentifier WakeDone
    $engine.RecognizeAsync([System.Speech.Recognition.RecognizeMode]::Multiple)
    [Console]::WriteLine('READY')
    [Console]::Out.Flush()
    while ($true) {
        $ev = Wait-Event -Timeout 15
        if ($null -eq $ev) { continue }
        $sid = $ev.SourceIdentifier
        $evArgs = $ev.SourceEventArgs
        Remove-Event -EventIdentifier $ev.EventIdentifier
        if ($sid -eq 'WakeRec' -and $null -ne $evArgs.Result) {
            $r = $evArgs.Result
            $need = if ($r.Text -match 'mitra|mithra|meetra|meethra') { 0.36 } else { 0.68 }
            if ($r.Confidence -ge $need) {
                [Console]::WriteLine('HEARD ' + $r.Text)
                [Console]::Out.Flush()
            }
        } elseif ($sid -eq 'WakeDone') {
            break
        }
    }
} finally {
    try { $engine.RecognizeAsyncCancel() } catch {}
    Get-EventSubscriber | Unregister-Event -Force -ErrorAction SilentlyContinue
    $engine.Dispose()
}
