param([switch]$TestAudio)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$culture=[Globalization.CultureInfo]::GetCultureInfo('en-US')
$engine=[System.Speech.Recognition.SpeechRecognitionEngine]::new($culture)
$spec=Get-Content -Raw (Join-Path $PSScriptRoot 'wake.json') | ConvertFrom-Json
$phrases=[Collections.Generic.List[string]]::new()
foreach($prefix in $spec.wake){$phrases.Add($prefix)}
foreach($cmd in $spec.commands.PSObject.Properties.Value){
  foreach($phrase in $cmd){
    $phrases.Add($phrase)
    foreach($prefix in $spec.wake){$phrases.Add("$prefix $phrase")}
  }
}
$grammar=[System.Speech.Recognition.GrammarBuilder]::new()
$grammar.Culture=$culture
$grammar.Append([System.Speech.Recognition.Choices]::new($phrases.ToArray()))
$engine.LoadGrammar([System.Speech.Recognition.Grammar]::new($grammar))
$engine.InitialSilenceTimeout=[TimeSpan]::Zero
$engine.EndSilenceTimeout=[TimeSpan]::FromMilliseconds(220)
try {
 if($TestAudio){
   $voice=[System.Speech.Synthesis.SpeechSynthesizer]::new()
   foreach($text in 'hey mitra','hey mitra open notepad','open calculator','stop'){
    $stream=[IO.MemoryStream]::new()
    $voice.SetOutputToWaveStream($stream)
    $voice.Speak($text)
    $voice.SetOutputToNull()
    $stream.Position=0
    $engine.SetInputToWaveStream($stream)
    $r=$engine.Recognize()
    Write-Output "$text => $($r.Text) $($r.Confidence)"
    $engine.SetInputToNull()
    $stream.Dispose()
   }
   $voice.Dispose()
   exit
 }
 $engine.SetInputToDefaultAudioDevice()
 $done=[Threading.ManualResetEventSlim]::new($false)
 $engine.add_SpeechRecognized({
   param($sender, $e)
   $r=$e.Result
   if($null -eq $r){ return }
   $need=if($r.Text -match 'mitra|mithra|meetra'){ 0.62 }else{ 0.78 }
   if($r.Confidence -ge $need){ [Console]::WriteLine('HEARD '+$r.Text) }
 })
 $engine.add_RecognizeCompleted({ $done.Set() })
 $engine.RecognizeAsync([System.Speech.Recognition.RecognizeMode]::Multiple)
 [Console]::WriteLine('READY')
 $done.Wait()
} finally {
 try{$engine.RecognizeAsyncCancel()}catch{}
 $engine.Dispose()
}
