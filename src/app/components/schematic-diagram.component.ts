import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { FlowPathFilter, WalkthroughStep } from '../models/hvac.models';
import { HvacCalculatorService } from '../services/hvac-calculator.service';

interface PathButton {
  id: FlowPathFilter;
  label: string;
}

@Component({
  selector: 'app-schematic-diagram',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section
      id="schematic"
      class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden scroll-mt-24"
    >
      <!-- Header & Interactive Pathway Controls -->
      <div
        class="p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div class="space-y-1">
          <div class="text-xs font-semibold" [ngClass]="eyebrowClass()">
            {{ hvac.activeDataset().schematicEyebrow
            }}<span *ngIf="hvac.dryerLoopEnabled()"> · Hybrid Dryer Loop</span>
          </div>
          <h2 class="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            {{ hvac.activeDataset().schematicTitle }}
          </h2>
          <p class="text-sm text-slate-500 dark:text-slate-400">
            {{ hvac.activeDataset().schematicDesc
            }}<span *ngIf="hvac.dryerLoopEnabled()">
              Includes hybrid exhaust-boosted 150°F DHW tank loop to the clothes dryer.
            </span>
          </p>
        </div>

        <div
          class="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter diagram pathways"
        >
          <button
            *ngFor="let btn of pathButtons()"
            type="button"
            (click)="hvac.setPathFilter(btn.id)"
            [attr.aria-pressed]="hvac.pathFilter() === btn.id"
            [ngClass]="
              hvac.pathFilter() === btn.id
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            "
            class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {{ btn.label }}
          </button>
        </div>
      </div>

      <!-- Responsive SVG Schematic Stage -->
      <div class="p-4 sm:p-6 lg:p-8 bg-slate-50/70 dark:bg-slate-950/60 overflow-x-auto">
        <div class="min-w-[780px] max-w-5xl mx-auto">
          <svg
            [attr.viewBox]="hvac.dryerLoopEnabled() ? '0 0 960 554' : '0 0 960 455'"
            class="schematic-svg w-full h-auto select-none"
            role="img"
            [attr.aria-label]="hvac.activeDataset().schematicTitle"
            xmlns="http://www.w3.org/2000/svg"
          >
            <!-- Shared Arrowhead Marker Definitions (fixes missing markers in original Winter SVG) -->
            <defs>
              <marker id="arrow-blue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb" />
              </marker>
              <marker id="arrow-sky" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284c7" />
              </marker>
              <marker id="arrow-cyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#0891b2" />
              </marker>
              <marker id="arrow-orange" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#f97316" />
              </marker>
              <marker id="arrow-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#ef4444" />
              </marker>
              <marker id="arrow-slate" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
              </marker>
            </defs>

            <!-- ==================== MODE 1: WINTER HEATING ==================== -->
            <g *ngIf="hvac.datasetKey() === 'winter'">
              <!-- Outdoor Environment -->
              <rect x="16" y="20" width="185" height="410" rx="14" class="svg-zone-out" stroke-width="1.5" />
              <text x="108" y="48" text-anchor="middle" font-size="11.5" font-weight="700" class="svg-text-sky" letter-spacing="0.06em">OUTSIDE AIR</text>
              <text x="108" y="65" text-anchor="middle" font-size="10.5" class="svg-text-muted">Ambient Heat Source</text>

              <rect x="36" y="95" width="145" height="100" rx="10" class="svg-card" stroke="#3b82f6" stroke-width="1.8" />
              <text x="108" y="120" text-anchor="middle" font-size="11.5" font-weight="700" class="svg-text-primary">Outdoor Coil</text>
              <text x="108" y="136" text-anchor="middle" font-size="10" class="svg-text-muted">(Evaporator)</text>
              <path d="M 55 152 H 160 M 55 162 H 160 M 55 172 H 160 M 55 182 H 160" stroke="#60a5fa" stroke-width="2.5" stroke-linecap="round" />
              <text x="108" y="214" text-anchor="middle" font-size="10.5" font-weight="600" class="svg-text-sky">+ Free Ambient Heat</text>

              <rect x="36" y="325" width="145" height="72" rx="10" class="svg-subcard" stroke-width="1.5" stroke-dasharray="4 3" />
              <text x="108" y="352" text-anchor="middle" font-size="10.5" font-weight="700" class="svg-text-secondary">Cooled Exhaust Vent</text>
              <text x="108" y="368" text-anchor="middle" font-size="9.5" class="svg-text-muted">~95°F (Heat Stripped)</text>
              <text x="108" y="383" text-anchor="middle" font-size="9.5" class="svg-text-muted">Safely Vented Outdoors</text>

              <!-- Insulated Wall -->
              <rect x="215" y="12" width="14" height="426" rx="7" class="svg-wall" />
              <text x="222" y="225" text-anchor="middle" font-size="9.5" font-weight="700" class="svg-text-secondary" transform="rotate(-90 222 225)" letter-spacing="0.12em">INSULATED HOUSE ENVELOPE</text>

              <!-- Indoor Space -->
              <rect x="243" y="20" width="701" height="410" rx="14" class="svg-zone-in-winter" stroke-width="1.5" />
              <text x="593" y="46" text-anchor="middle" font-size="11.5" font-weight="700" class="svg-text-emerald" letter-spacing="0.05em">INSIDE HOUSE — TOTAL HEAT CAPTURE (~145% EFFECTIVE EFFICIENCY)</text>

              <!-- Fuel Input -->
              <rect x="262" y="218" width="110" height="44" rx="8" class="svg-gas" stroke-width="1.5" />
              <text x="317" y="237" text-anchor="middle" font-size="10.5" font-weight="700" class="svg-text-amber">Natural Gas Line</text>
              <text x="317" y="252" text-anchor="middle" font-size="9.5" class="svg-text-muted">100% Fuel Input</text>
              <path d="M 372 240 H 404" stroke="#f59e0b" stroke-width="3" marker-end="url(#arrow-orange)" />

              <!-- Engine Block -->
              <rect x="410" y="192" width="155" height="96" rx="12" fill="#1e293b" stroke="#475569" stroke-width="1.8" />
              <text x="487" y="218" text-anchor="middle" font-size="12.5" font-weight="700" fill="#ffffff">Natural Gas Engine</text>
              <text x="487" y="235" text-anchor="middle" font-size="10" fill="#34d399">Shaft: HP + Blower Fan</text>
              <text x="487" y="250" text-anchor="middle" font-size="10" fill="#fca5a5">70–75% Engine Heat</text>
              <rect x="430" y="262" width="114" height="16" rx="4" fill="#334155" />
              <text x="487" y="273" text-anchor="middle" font-size="8.5" font-weight="600" fill="#34d399">ZERO GRID ELECTRICITY</text>

              <!-- Pathway 1: Heat Pump Loop -->
              <g
                class="flow-group"
                [style.opacity]="getOpacity('heatpump')"
                (click)="togglePath('heatpump')"
              >
                <line x1="487" y1="192" x2="487" y2="148" stroke="#10b981" stroke-width="4.5" />
                <text x="556" y="174" font-size="9.5" font-weight="700" class="svg-text-emerald">Belt Drive: HP + Blower</text>
                <path d="M 487 166 H 750 V 118 H 762" fill="none" stroke="#10b981" stroke-width="2.5" stroke-dasharray="5 3" marker-end="url(#arrow-red)" />
                <rect x="410" y="76" width="235" height="70" rx="10" class="svg-card" stroke="#3b82f6" stroke-width="1.8" />
                <text x="527" y="100" text-anchor="middle" font-size="11.5" font-weight="700" class="svg-text-primary">1. Heat Pump Compressor &amp; Condenser</text>
                <text x="527" y="117" text-anchor="middle" font-size="9.5" class="svg-text-secondary">Pumps outdoor heat indoors (COP ~2.5–3.0)</text>
                <text x="527" y="133" text-anchor="middle" font-size="9.5" font-weight="600" class="svg-text-sky">Yields ~75 units heat per 100 units gas</text>
                <path d="M 181 125 H 404" stroke="#2563eb" stroke-width="3" class="animate-flow" marker-end="url(#arrow-blue)" />
                <text x="315" y="116" text-anchor="middle" font-size="9.5" font-weight="600" class="svg-text-sky">Warm Refrigerant</text>
                <path d="M 410 140 H 187" stroke="#60a5fa" stroke-width="2" stroke-dasharray="4 4" marker-end="url(#arrow-blue)" />
                <path d="M 645 111 H 740" stroke="#ef4444" stroke-width="3.2" class="animate-flow" marker-end="url(#arrow-red)" />
              </g>

              <!-- Pathway 2: Engine Radiator -->
              <g
                class="flow-group"
                [style.opacity]="getOpacity('radiator')"
                (click)="togglePath('radiator')"
              >
                <path d="M 565 222 H 604" stroke="#f97316" stroke-width="3.2" class="animate-flow" marker-end="url(#arrow-orange)" />
                <path d="M 605 256 H 571" stroke="#fb923c" stroke-width="2" stroke-dasharray="3 3" marker-end="url(#arrow-orange)" />
                <rect x="610" y="192" width="125" height="96" rx="10" class="svg-card" stroke="#f97316" stroke-width="1.8" />
                <text x="672" y="215" text-anchor="middle" font-size="11" font-weight="700" class="svg-text-primary">2. Engine Radiator</text>
                <text x="672" y="230" text-anchor="middle" font-size="9.5" class="svg-text-muted">Liquid Coolant Loop</text>
                <path d="M 632 242 V 274 M 644 242 V 274 M 656 242 V 274 M 668 242 V 274 M 680 242 V 274 M 692 242 V 274 M 704 242 V 274 M 714 242 V 274" stroke="#f97316" stroke-width="2.5" stroke-linecap="round" />
                <path d="M 735 240 H 762" stroke="#ef4444" stroke-width="3.2" class="animate-flow" marker-end="url(#arrow-red)" />
              </g>

              <!-- Pathway 3: Corrugated Exhaust -->
              <g
                class="flow-group"
                [style.opacity]="getOpacity('exhaust')"
                (click)="togglePath('exhaust')"
              >
                <path d="M 487 288 V 330 H 509" stroke="#ef4444" stroke-width="3.5" class="animate-flow" marker-end="url(#arrow-red)" />
                <text x="424" y="316" text-anchor="middle" font-size="9.5" font-weight="700" class="svg-text-red">Hot Exhaust (~900°F)</text>
                <rect x="515" y="312" width="220" height="96" rx="10" class="svg-card" stroke="#ef4444" stroke-width="1.8" />
                <text x="625" y="333" text-anchor="middle" font-size="11" font-weight="700" class="svg-text-primary">3. Corrugated Exhaust Vent</text>
                <text x="625" y="347" text-anchor="middle" font-size="9.2" class="svg-text-muted">High-Surface-Area Air-to-Air Exchanger</text>
                <path d="M 530 374 Q 538 358, 546 374 T 562 374 T 578 374 T 594 374 T 610 374 T 626 374 T 642 374 T 658 374 T 674 374 T 690 374 T 706 374 T 720 374" fill="none" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round" />
                <text x="625" y="398" text-anchor="middle" font-size="9" font-weight="600" class="svg-text-red">Blower pulls heat off corrugated ridges</text>
                <path d="M 515 382 H 187" stroke="#64748b" stroke-width="2.8" class="animate-flow-slow" marker-end="url(#arrow-slate)" />
                <text x="345" y="374" text-anchor="middle" font-size="9.5" font-weight="600" class="svg-text-muted">Sealed Cooled Exhaust Pipe</text>
                <path d="M 735 360 H 762" stroke="#ef4444" stroke-width="3.2" class="animate-flow" marker-end="url(#arrow-red)" />
              </g>

              <!-- House Air Ducts -->
              <rect x="768" y="76" width="158" height="332" rx="12" class="svg-ducts-hot" stroke-width="1.8" />
              <text x="847" y="102" text-anchor="middle" font-size="12" font-weight="800" class="svg-text-red">HOUSE DUCTS</text>
              <text x="847" y="119" text-anchor="middle" font-size="9.5" font-weight="700" class="svg-text-emerald">Engine-Driven Blower</text>
              <text x="847" y="133" text-anchor="middle" font-size="8.8" class="svg-text-muted">(Saves ~$0.06/thm electric)</text>

              <rect x="782" y="145" width="130" height="58" rx="8" class="svg-card" stroke="#fca5a5" stroke-width="1.2" />
              <text x="847" y="166" text-anchor="middle" font-size="9.5" font-weight="700" class="svg-text-sky">Heat Pump Output</text>
              <text x="847" y="182" text-anchor="middle" font-size="11" font-weight="800" class="svg-text-primary">~75 Units Heat</text>
              <text x="847" y="195" text-anchor="middle" font-size="8.8" class="svg-text-muted">(From outdoor air)</text>

              <rect x="782" y="216" width="130" height="58" rx="8" class="svg-card" stroke="#fca5a5" stroke-width="1.2" />
              <text x="847" y="237" text-anchor="middle" font-size="9.5" font-weight="700" class="svg-text-orange">Radiator Recovery</text>
              <text x="847" y="253" text-anchor="middle" font-size="11" font-weight="800" class="svg-text-primary">~40 Units Heat</text>
              <text x="847" y="266" text-anchor="middle" font-size="8.8" class="svg-text-muted">(Engine block cooling)</text>

              <rect x="782" y="287" width="130" height="58" rx="8" class="svg-card" stroke="#fca5a5" stroke-width="1.2" />
              <text x="847" y="308" text-anchor="middle" font-size="9.5" font-weight="700" class="svg-text-red">Exhaust Recovery</text>
              <text x="847" y="324" text-anchor="middle" font-size="11" font-weight="800" class="svg-text-primary">~30 Units Heat</text>
              <text x="847" y="337" text-anchor="middle" font-size="8.8" class="svg-text-muted">(Corrugated vent)</text>

              <rect x="782" y="356" width="130" height="40" rx="8" fill="#059669" />
              <text x="847" y="373" text-anchor="middle" font-size="9.2" font-weight="700" fill="#d1fae5">TOTAL INDOOR HEAT</text>
              <text x="847" y="388" text-anchor="middle" font-size="11.5" font-weight="800" fill="#ffffff">~145 Units / 100 Gas</text>
            </g>

            <!-- ==================== MODE 2: SUMMER OUTDOOR CONDENSER ==================== -->
            <g *ngIf="hvac.datasetKey() === 'summer'">
              <rect x="16" y="20" width="190" height="415" rx="14" class="svg-zone-out" stroke-width="1.5" />
              <text x="111" y="48" text-anchor="middle" font-size="11.5" font-weight="700" class="svg-text-orange" letter-spacing="0.06em">OUTSIDE AIR</text>
              <text x="111" y="65" text-anchor="middle" font-size="10.5" class="svg-text-muted">Condenser &amp; Exhaust</text>

              <rect x="34" y="88" width="154" height="96" rx="10" class="svg-card" stroke="#ef4444" stroke-width="1.8" />
              <text x="111" y="112" text-anchor="middle" font-size="11.5" font-weight="700" class="svg-text-primary">Outdoor Condenser</text>
              <text x="111" y="128" text-anchor="middle" font-size="9.5" class="svg-text-red">Rejects House Heat</text>
              <path d="M 55 144 H 167 M 55 154 H 167 M 55 164 H 167 M 55 174 H 167" stroke="#f87171" stroke-width="2.5" stroke-linecap="round" />

              <rect x="34" y="206" width="154" height="78" rx="10" class="svg-subcard" stroke-width="1.5" stroke-dasharray="4 3" />
              <text x="111" y="230" text-anchor="middle" font-size="10.2" font-weight="700" class="svg-text-secondary">Tank Full Overflow</text>
              <text x="111" y="246" text-anchor="middle" font-size="9.2" class="svg-text-muted">Only active if water</text>
              <text x="111" y="260" text-anchor="middle" font-size="9.2" class="svg-text-muted">tank reaches 140°F</text>

              <rect x="34" y="314" width="154" height="84" rx="10" class="svg-subcard" stroke-width="1.5" stroke-dasharray="4 3" />
              <text x="111" y="340" text-anchor="middle" font-size="10.5" font-weight="700" class="svg-text-secondary">Cooled Exhaust Vent</text>
              <text x="111" y="356" text-anchor="middle" font-size="9.2" class="svg-text-muted">~105°F (Heat transferred</text>
              <text x="111" y="370" text-anchor="middle" font-size="9.2" class="svg-text-muted">to water heater)</text>

              <rect x="220" y="12" width="14" height="431" rx="7" class="svg-wall" />
              <text x="227" y="227" text-anchor="middle" font-size="9.5" font-weight="700" class="svg-text-secondary" transform="rotate(-90 227 227)" letter-spacing="0.12em">INSULATED HOUSE ENVELOPE</text>

              <rect x="248" y="20" width="696" height="415" rx="14" class="svg-zone-in-summer" stroke-width="1.5" />
              <text x="596" y="46" text-anchor="middle" font-size="11.5" font-weight="700" class="svg-text-sky" letter-spacing="0.05em">INSIDE HOUSE — REVERSED COOLING + DHW RECOVERY (170% COMBINED)</text>

              <rect x="266" y="224" width="108" height="44" rx="8" class="svg-gas" stroke-width="1.5" />
              <text x="320" y="243" text-anchor="middle" font-size="10.5" font-weight="700" class="svg-text-amber">Natural Gas Line</text>
              <text x="320" y="258" text-anchor="middle" font-size="9.5" class="svg-text-muted">100% Fuel Input</text>
              <path d="M 374 246 H 404" stroke="#f59e0b" stroke-width="3" marker-end="url(#arrow-orange)" />

              <rect x="410" y="198" width="152" height="96" rx="12" fill="#1e293b" stroke="#475569" stroke-width="1.8" />
              <text x="486" y="224" text-anchor="middle" font-size="12.5" font-weight="700" fill="#ffffff">Natural Gas Engine</text>
              <text x="486" y="241" text-anchor="middle" font-size="10" fill="#38bdf8">Shaft: AC + Blower Fan</text>
              <text x="486" y="256" text-anchor="middle" font-size="10" fill="#fdba74">72% Heat → Water Tank</text>
              <rect x="428" y="268" width="116" height="16" rx="4" fill="#334155" />
              <text x="486" y="279" text-anchor="middle" font-size="8.5" font-weight="600" fill="#34d399">ZERO GRID ELECTRICITY</text>

              <g class="flow-group" [style.opacity]="getOpacity('heatpump')" (click)="togglePath('heatpump')">
                <line x1="486" y1="198" x2="486" y2="152" stroke="#0284c7" stroke-width="4.5" />
                <text x="556" y="178" font-size="9.5" font-weight="700" class="svg-text-sky">Belt Drive: AC + Blower</text>
                <path d="M 486 168 H 736 V 92 H 748" fill="none" stroke="#10b981" stroke-width="2.5" stroke-dasharray="5 3" marker-end="url(#arrow-sky)" />
                <rect x="410" y="76" width="248" height="74" rx="10" class="svg-card" stroke="#0284c7" stroke-width="1.8" />
                <text x="534" y="100" text-anchor="middle" font-size="11.5" font-weight="700" class="svg-text-primary">1. Reversed Valve + Evaporator</text>
                <text x="534" y="117" text-anchor="middle" font-size="9.5" class="svg-text-secondary">Absorbs indoor heat &amp; humidity (COP ~3.75)</text>
                <text x="534" y="133" text-anchor="middle" font-size="9.5" font-weight="600" class="svg-text-sky">Removes ~105 units heat per 100 gas</text>
                <path d="M 410 116 H 194" stroke="#ef4444" stroke-width="3" class="animate-flow" marker-end="url(#arrow-red)" />
                <text x="318" y="107" text-anchor="middle" font-size="9.5" font-weight="600" class="svg-text-red">House Heat Pumped Out</text>
                <path d="M 188 134 H 404" stroke="#38bdf8" stroke-width="2.5" stroke-dasharray="4 4" marker-end="url(#arrow-sky)" />
                <path d="M 658 113 H 746" stroke="#0284c7" stroke-width="3.8" class="animate-flow" marker-end="url(#arrow-sky)" />
              </g>

              <g class="flow-group" [style.opacity]="getOpacity('radiator')" (click)="togglePath('radiator')">
                <rect x="582" y="206" width="142" height="78" rx="10" class="svg-card" stroke="#f97316" stroke-width="1.8" />
                <text x="653" y="229" text-anchor="middle" font-size="10.8" font-weight="700" class="svg-text-primary">2. Coolant Heat Exch.</text>
                <text x="653" y="245" text-anchor="middle" font-size="9.2" class="svg-text-orange" font-weight="600">Double-Wall Coil</text>
                <text x="653" y="261" text-anchor="middle" font-size="9" class="svg-text-muted">+38 Units → Water Tank</text>
                <path d="M 562 245 H 578" stroke="#f97316" stroke-width="3" />
                <path d="M 724 245 H 746" stroke="#f97316" stroke-width="3.2" class="animate-flow" marker-end="url(#arrow-orange)" />
              </g>

              <g class="flow-group" [style.opacity]="getOpacity('exhaust')" (click)="togglePath('exhaust')">
                <path d="M 486 294 V 356 H 509" stroke="#ef4444" stroke-width="3.5" class="animate-flow" marker-end="url(#arrow-red)" />
                <rect x="515" y="316" width="209" height="82" rx="10" class="svg-card" stroke="#ef4444" stroke-width="1.8" />
                <text x="619" y="338" text-anchor="middle" font-size="10.8" font-weight="700" class="svg-text-primary">3. Exhaust Water Jacket</text>
                <text x="619" y="354" text-anchor="middle" font-size="9.2" class="svg-text-muted">Captures flue heat into water loop</text>
                <text x="619" y="370" text-anchor="middle" font-size="9.2" font-weight="600" class="svg-text-red">+27 Units → Water Tank</text>
                <path d="M 724 356 H 746" stroke="#ef4444" stroke-width="3.2" class="animate-flow" marker-end="url(#arrow-red)" />
                <path d="M 515 382 H 194" stroke="#64748b" stroke-width="2.8" class="animate-flow-slow" marker-end="url(#arrow-slate)" />
                <text x="348" y="374" text-anchor="middle" font-size="9.5" font-weight="600" class="svg-text-muted">Cooled Exhaust Pipe</text>
              </g>

              <rect x="752" y="72" width="176" height="106" rx="12" class="svg-ducts-cold" stroke-width="1.8" />
              <text x="840" y="94" text-anchor="middle" font-size="11.5" font-weight="800" class="svg-text-sky">HOUSE AIR DUCTS</text>
              <text x="840" y="109" text-anchor="middle" font-size="9.2" font-weight="700" class="svg-text-emerald">Engine-Driven Blower Fan</text>
              <text x="840" y="124" text-anchor="middle" font-size="10.2" font-weight="800" class="svg-text-primary">-105 Units Heat Removed</text>
              <rect x="772" y="136" width="136" height="28" rx="6" fill="#0284c7" />
              <text x="840" y="154" text-anchor="middle" font-size="9.2" font-weight="700" fill="#ffffff">AC + Blower = 0 kWh Grid</text>

              <rect x="752" y="194" width="176" height="222" rx="12" class="svg-tank" stroke-width="1.8" />
              <text x="840" y="218" text-anchor="middle" font-size="11.5" font-weight="800" class="svg-text-orange">HOT WATER TANK</text>
              <text x="840" y="234" text-anchor="middle" font-size="9.5" font-weight="600" class="svg-text-muted">Free Summer DHW Heat</text>

              <rect x="768" y="246" width="144" height="44" rx="8" class="svg-card" stroke="#fdba74" stroke-width="1.2" />
              <text x="840" y="264" text-anchor="middle" font-size="9.2" font-weight="700" class="svg-text-orange">Radiator + Exhaust</text>
              <text x="840" y="280" text-anchor="middle" font-size="10.5" font-weight="800" class="svg-text-primary">+65 Units Hot Water</text>

              <rect x="768" y="300" width="144" height="44" rx="8" class="svg-card" stroke="#86efac" stroke-width="1.2" />
              <text x="840" y="318" text-anchor="middle" font-size="9.2" font-weight="700" class="svg-text-emerald">Utility Bill Credit</text>
              <text x="840" y="334" text-anchor="middle" font-size="10.5" font-weight="800" class="svg-text-primary">Saves ~$1.16 / Therm</text>

              <rect x="768" y="356" width="144" height="46" rx="8" fill="#059669" />
              <text x="840" y="375" text-anchor="middle" font-size="9.2" font-weight="700" fill="#d1fae5">NET COOLING COST</text>
              <text x="840" y="391" text-anchor="middle" font-size="11.5" font-weight="800" fill="#ffffff">
                ~{{ hvac.formatCurrency(hvac.computedSystems()[0].costPerTherm, 2) }} / Therm
              </text>
            </g>

            <!-- ==================== MODE 3: SUMMER POOL CONDENSER DUMP ==================== -->
            <g *ngIf="hvac.datasetKey() === 'summer_pool'">
              <rect x="16" y="20" width="190" height="415" rx="14" class="svg-zone-out-pool" stroke-width="1.5" />
              <text x="111" y="46" text-anchor="middle" font-size="11.5" font-weight="800" class="svg-text-cyan" letter-spacing="0.06em">SWIMMING POOL</text>
              <text x="111" y="62" text-anchor="middle" font-size="10" class="svg-text-muted">Primary Thermal Heat Sink</text>

              <rect x="30" y="76" width="162" height="196" rx="12" class="svg-pool-basin" stroke-width="1.8" />
              <text x="111" y="98" text-anchor="middle" font-size="11" font-weight="800" class="svg-text-cyan">Titanium Pool Coil</text>
              <text x="111" y="113" text-anchor="middle" font-size="9.2" class="svg-text-muted">78–84°F Water Loop</text>
              <path d="M 46 130 Q 62 122, 78 130 T 110 130 T 142 130 T 174 130" fill="none" stroke="#0891b2" stroke-width="2.4" stroke-linecap="round" />
              <path d="M 46 144 Q 62 136, 78 144 T 110 144 T 142 144 T 174 144" fill="none" stroke="#06b6d4" stroke-width="2" stroke-linecap="round" />

              <rect x="40" y="158" width="142" height="46" rx="8" class="svg-card" stroke="#67e8f9" stroke-width="1.2" />
              <text x="111" y="177" text-anchor="middle" font-size="9.5" font-weight="700" class="svg-text-cyan">AC Heat + Overflow</text>
              <text x="111" y="193" text-anchor="middle" font-size="10.5" font-weight="800" class="svg-text-primary">+145 Units Pool Heat</text>

              <rect x="40" y="212" width="142" height="48" rx="8" fill="#0891b2" />
              <text x="111" y="231" text-anchor="middle" font-size="9" font-weight="700" fill="#cffafe">POOL HEATER SAVINGS</text>
              <text x="111" y="247" text-anchor="middle" font-size="11" font-weight="800" fill="#ffffff">Saves ~$1.24 / Therm</text>

              <rect x="34" y="302" width="154" height="96" rx="10" class="svg-subcard" stroke-width="1.5" stroke-dasharray="4 3" />
              <text x="111" y="332" text-anchor="middle" font-size="10.5" font-weight="700" class="svg-text-secondary">Cooled Exhaust Vent</text>
              <text x="111" y="349" text-anchor="middle" font-size="9.2" class="svg-text-muted">~105°F (Heat transferred</text>
              <text x="111" y="363" text-anchor="middle" font-size="9.2" class="svg-text-muted">to water tank &amp; pool)</text>

              <rect x="220" y="12" width="14" height="431" rx="7" class="svg-wall" />
              <text x="227" y="227" text-anchor="middle" font-size="9.5" font-weight="700" class="svg-text-secondary" transform="rotate(-90 227 227)" letter-spacing="0.12em">INSULATED HOUSE ENVELOPE</text>

              <rect x="248" y="20" width="696" height="415" rx="14" class="svg-zone-in-summer" stroke-width="1.5" />
              <text x="596" y="46" text-anchor="middle" font-size="11.5" font-weight="700" class="svg-text-cyan" letter-spacing="0.05em">INSIDE HOUSE — AC + DHW TANK + POOL RECOVERY (295% COMBINED)</text>

              <rect x="266" y="224" width="108" height="44" rx="8" class="svg-gas" stroke-width="1.5" />
              <text x="320" y="243" text-anchor="middle" font-size="10.5" font-weight="700" class="svg-text-amber">Natural Gas Line</text>
              <text x="320" y="258" text-anchor="middle" font-size="9.5" class="svg-text-muted">100% Fuel Input</text>
              <path d="M 374 246 H 404" stroke="#f59e0b" stroke-width="3" marker-end="url(#arrow-orange)" />

              <rect x="410" y="198" width="152" height="96" rx="12" fill="#1e293b" stroke="#475569" stroke-width="1.8" />
              <text x="486" y="224" text-anchor="middle" font-size="12.5" font-weight="700" fill="#ffffff">Natural Gas Engine</text>
              <text x="486" y="241" text-anchor="middle" font-size="10" fill="#38bdf8">Shaft: AC + Blower Fan</text>
              <text x="486" y="256" text-anchor="middle" font-size="10" fill="#fdba74">72% Heat → DHW / Pool</text>
              <rect x="428" y="268" width="116" height="16" rx="4" fill="#334155" />
              <text x="486" y="279" text-anchor="middle" font-size="8.5" font-weight="600" fill="#34d399">ZERO GRID ELECTRICITY</text>

              <g class="flow-group" [style.opacity]="getOpacity('heatpump')" (click)="togglePath('heatpump')">
                <line x1="486" y1="198" x2="486" y2="152" stroke="#0891b2" stroke-width="4.5" />
                <text x="556" y="178" font-size="9.5" font-weight="700" class="svg-text-cyan">Belt Drive: AC + Blower</text>
                <path d="M 486 168 H 736 V 92 H 748" fill="none" stroke="#10b981" stroke-width="2.5" stroke-dasharray="5 3" marker-end="url(#arrow-sky)" />
                <rect x="410" y="76" width="248" height="74" rx="10" class="svg-card" stroke="#0891b2" stroke-width="1.8" />
                <text x="534" y="100" text-anchor="middle" font-size="11.5" font-weight="700" class="svg-text-primary">1. Water-Cooled AC + Evaporator</text>
                <text x="534" y="117" text-anchor="middle" font-size="9.5" class="svg-text-secondary">80°F pool sink boosts COP to ~4.4</text>
                <text x="534" y="133" text-anchor="middle" font-size="9.5" font-weight="600" class="svg-text-cyan">Removes ~125 units heat → Pool</text>
                <path d="M 410 112 H 198" stroke="#ef4444" stroke-width="3.2" class="animate-flow" marker-end="url(#arrow-red)" />
                <text x="318" y="103" text-anchor="middle" font-size="9.5" font-weight="700" class="svg-text-red">House Heat → Pool Coil</text>
                <path d="M 192 132 H 404" stroke="#06b6d4" stroke-width="2.5" stroke-dasharray="4 4" marker-end="url(#arrow-cyan)" />
                <path d="M 658 113 H 746" stroke="#0284c7" stroke-width="3.8" class="animate-flow" marker-end="url(#arrow-sky)" />
              </g>

              <g class="flow-group" [style.opacity]="getOpacity('radiator')" (click)="togglePath('radiator')">
                <rect x="582" y="206" width="142" height="78" rx="10" class="svg-card" stroke="#f97316" stroke-width="1.8" />
                <text x="653" y="229" text-anchor="middle" font-size="10.8" font-weight="700" class="svg-text-primary">2. Coolant Heat Exch.</text>
                <text x="653" y="245" text-anchor="middle" font-size="9.2" class="svg-text-orange" font-weight="600">DHW + Pool Diverter</text>
                <text x="653" y="261" text-anchor="middle" font-size="9" class="svg-text-muted">+38 Units → Tank / Pool</text>
                <path d="M 562 245 H 578" stroke="#f97316" stroke-width="3" />
                <path d="M 724 245 H 746" stroke="#f97316" stroke-width="3.2" class="animate-flow" marker-end="url(#arrow-orange)" />
                <path d="M 653 206 V 188 H 198" fill="none" stroke="#f97316" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#arrow-orange)" />
                <text x="322" y="182" text-anchor="middle" font-size="9" font-weight="600" class="svg-text-orange">Tank &gt;140°F Overflow → Pool</text>
              </g>

              <g class="flow-group" [style.opacity]="getOpacity('exhaust')" (click)="togglePath('exhaust')">
                <path d="M 486 294 V 356 H 509" stroke="#ef4444" stroke-width="3.5" class="animate-flow" marker-end="url(#arrow-red)" />
                <rect x="515" y="316" width="209" height="82" rx="10" class="svg-card" stroke="#ef4444" stroke-width="1.8" />
                <text x="619" y="338" text-anchor="middle" font-size="10.8" font-weight="700" class="svg-text-primary">3. Exhaust Water Jacket</text>
                <text x="619" y="354" text-anchor="middle" font-size="9.2" class="svg-text-muted">Captures flue heat into water loop</text>
                <text x="619" y="370" text-anchor="middle" font-size="9.2" font-weight="600" class="svg-text-red">+27 Units → DHW / Pool</text>
                <path d="M 724 356 H 746" stroke="#ef4444" stroke-width="3.2" class="animate-flow" marker-end="url(#arrow-red)" />
                <path d="M 515 382 H 194" stroke="#64748b" stroke-width="2.8" class="animate-flow-slow" marker-end="url(#arrow-slate)" />
                <text x="348" y="374" text-anchor="middle" font-size="9.5" font-weight="600" class="svg-text-muted">Cooled Exhaust Pipe</text>
              </g>

              <rect x="752" y="72" width="176" height="106" rx="12" class="svg-ducts-cold" stroke-width="1.8" />
              <text x="840" y="94" text-anchor="middle" font-size="11.5" font-weight="800" class="svg-text-sky">HOUSE AIR DUCTS</text>
              <text x="840" y="109" text-anchor="middle" font-size="9.2" font-weight="700" class="svg-text-emerald">Engine-Driven Blower Fan</text>
              <text x="840" y="124" text-anchor="middle" font-size="10.2" font-weight="800" class="svg-text-primary">-125 Units Heat Removed</text>
              <rect x="772" y="136" width="136" height="28" rx="6" fill="#0284c7" />
              <text x="840" y="154" text-anchor="middle" font-size="9.2" font-weight="700" fill="#ffffff">AC + Blower = 0 kWh Grid</text>

              <rect x="752" y="194" width="176" height="222" rx="12" class="svg-tank" stroke-width="1.8" />
              <text x="840" y="218" text-anchor="middle" font-size="11.5" font-weight="800" class="svg-text-orange">HOT WATER TANK</text>
              <text x="840" y="234" text-anchor="middle" font-size="9.5" font-weight="600" class="svg-text-muted">100% Free DHW + Overflow</text>

              <rect x="768" y="246" width="144" height="44" rx="8" class="svg-card" stroke="#fdba74" stroke-width="1.2" />
              <text x="840" y="264" text-anchor="middle" font-size="9.2" font-weight="700" class="svg-text-orange">DHW + Pool Credits</text>
              <text x="840" y="280" text-anchor="middle" font-size="10.5" font-weight="800" class="svg-text-primary">Saves $2.40 / Therm</text>

              <rect x="768" y="300" width="144" height="44" rx="8" class="svg-card" stroke="#86efac" stroke-width="1.2" />
              <text x="840" y="318" text-anchor="middle" font-size="9.2" font-weight="700" class="svg-text-emerald">Gross Gas Fuel Burn</text>
              <text x="840" y="334" text-anchor="middle" font-size="10.5" font-weight="800" class="svg-text-primary">Only ~$0.48 / Therm</text>

              <rect x="768" y="356" width="144" height="46" rx="8" fill="#059669" />
              <text x="840" y="375" text-anchor="middle" font-size="9.2" font-weight="700" fill="#d1fae5">NET OPERATING RESULT</text>
              <text x="840" y="391" text-anchor="middle" font-size="11.2" font-weight="800" fill="#ffffff">
                {{ hvac.formatCurrency(hvac.computedSystems()[0].costPerTherm, 2) }} / Therm
              </text>
            </g>

            <!-- ==================== OPTIONAL MODULE 4: HYBRID DRYER LOOP ==================== -->
            <g *ngIf="hvac.dryerLoopEnabled()">
              <rect x="248" y="452" width="696" height="86" rx="12" class="svg-dryer-bg" stroke-width="1.8" />
              <rect x="266" y="464" width="225" height="62" rx="8" class="svg-card" stroke="#fcd34d" stroke-width="1.2" />
              <text x="378" y="482" text-anchor="middle" font-size="10" font-weight="800" class="svg-text-amber">HYBRID TANK BATTERY (145–155°F)</text>
              <text x="378" y="497" text-anchor="middle" font-size="9.2" class="svg-text-secondary">Boosted by Exhaust Water Jacket</text>
              <text x="378" y="511" text-anchor="middle" font-size="9" font-weight="600" class="svg-text-emerald">Works Anytime (Even Engine Off)</text>

              <path d="M 491 482 H 558" stroke="#ef4444" stroke-width="3.2" class="animate-flow" marker-end="url(#arrow-red)" />
              <text x="524" y="474" text-anchor="middle" font-size="8.8" font-weight="700" class="svg-text-red">150°F Supply</text>
              <path d="M 558 508 H 496" stroke="#3b82f6" stroke-width="2.4" stroke-dasharray="4 3" />
              <text x="524" y="522" text-anchor="middle" font-size="8.8" font-weight="600" class="svg-text-sky">Cool Return</text>

              <rect x="564" y="464" width="364" height="62" rx="8" class="svg-card" stroke="#f59e0b" stroke-width="1.8" />
              <text x="746" y="482" text-anchor="middle" font-size="10.8" font-weight="800" class="svg-text-primary">4. Hybrid Hydronic Dryer (Air-to-Water Coil)</text>
              <text x="746" y="497" text-anchor="middle" font-size="9.2" class="svg-text-secondary">Fast 150°F water coil heat · Zero exhaust-to-lint fire/CO risk</text>
              <text x="746" y="511" text-anchor="middle" font-size="9.2" font-weight="700" class="svg-text-emerald">
                Saves ~{{ hvac.formatCurrency(hvac.dryerCreditPerTherm(), 2) }}/therm in laundry electricity
              </text>
            </g>
          </svg>
        </div>
      </div>

      <!-- 3- or 4-Step Mechanical Walkthrough Cards -->
      <div
        [ngClass]="
          hvac.dryerLoopEnabled()
            ? 'md:grid-cols-2 lg:grid-cols-4'
            : 'md:grid-cols-3'
        "
        class="grid grid-cols-1 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
      >
        <div
          *ngFor="let step of hvac.walkthroughSteps(); trackBy: trackByStepNum"
          class="p-5 space-y-2"
        >
          <div class="flex items-center gap-2 font-display font-bold text-sm" [ngClass]="step.accentClass">
            <span
              class="w-5 h-5 rounded-full inline-flex items-center justify-center font-mono text-[11px] font-bold shrink-0"
              [ngClass]="step.numBgClass"
            >
              {{ step.num }}
            </span>
            <span>{{ step.title }}</span>
          </div>
          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {{ step.desc }}
          </p>
        </div>
      </div>
    </section>
  `,
})
export class SchematicDiagramComponent {
  readonly hvac = inject(HvacCalculatorService);

  readonly pathButtons = computed<PathButton[]>(() => {
    const labels = this.hvac.activeDataset().pathLabels;
    return [
      { id: 'all', label: 'All Flows' },
      { id: 'heatpump', label: labels.heatpump },
      { id: 'radiator', label: labels.radiator },
      { id: 'exhaust', label: labels.exhaust },
    ];
  });

  eyebrowClass(): string {
    if (this.hvac.season() === 'winter') return 'text-emerald-700 dark:text-emerald-400';
    return this.hvac.summerSink() === 'pool'
      ? 'text-cyan-700 dark:text-cyan-400'
      : 'text-sky-700 dark:text-sky-400';
  }

  getOpacity(path: Exclude<FlowPathFilter, 'all'>): number {
    const active = this.hvac.pathFilter();
    return active === 'all' || active === path ? 1 : 0.2;
  }

  togglePath(path: Exclude<FlowPathFilter, 'all'>): void {
    this.hvac.setPathFilter(this.hvac.pathFilter() === path ? 'all' : path);
  }

  trackByStepNum(_index: number, step: WalkthroughStep): number {
    return step.num;
  }
}
