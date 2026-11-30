/**
 * jQuery UI Widget for DataSeriesMeasurement
 *
 * @copyright 2026 (c) Sahana Software Foundation
 * @license MIT
 */

/* jshint esversion: 6 */

(function($, undefined) {
    "use strict";
    var dsFormID = 0;

    class Group {
        /**
         * @param {number} id
         * @param {string} name
         */
        constructor(id, name) {
            this.id = id;
            this.name = name;
            this._samples = [];
        }

        /**
         * @returns {Group}
         */
        clone() {
            return new Group(this.id, this.name);
        }

        /**
         * @returns {boolean}
         */
        isEmpty() {
            for (const sample of this._samples) {
                if (!sample.isEmpty()) {
                    return false;
                }
            }

            return true;
        }

        /**
         * @returns {HTMLDivElement}
         */
        getHtml(namespace) {
            const $groupElement = $('<div class="dsform-parameter-group">');

            const $groupTitle =  $('<label class="dsform-parameter-group-title">').text(this.name);
            $groupElement.append($groupTitle);

            for (const sample of this._samples) {
                $groupElement.append(sample.getHtml(namespace));
            }

            return $groupElement;
        }

        /**
         * @param {Sample} sample
         */
        addSample(sample) {
            this._samples.push(sample);
        }
    }

    class Sample {
        /**
         * @param {number} id
         * @param {string} name
         * @param {boolean} isFolded
         */
        constructor(id, name, isFolded=true) {
            this.id = id;
            this.name = name;
            this.isFolded = isFolded;
            this._parameters = [];
            this.container = undefined;
        }

        /**
         * @returns {Sample}
         */
        clone() {
            return new Sample(this.id, this.name, this.isFolded);
        }

        /**
         * @returns {boolean}
         */
        isEmpty() {
            return this._parameters.length === 0;
        }

        /**
         * @returns {HTMLDivElement}
         */
        getHtml(namespace) {
            const sample = $('<div class="dsform-sample">');
            const header = $('<div class="dsform-sample-header">');
            const sampleTitle = $('<label class="dsform-sample-title">').text(this.name);
            const buttonAddSample = $('<input type="button">');
            buttonAddSample.attr('value', '>');
            $(buttonAddSample).on(
                'click' + namespace,
                () => {
                    for (const parameter of this._parameters) {
                        parameter.setSelected(true);
                    }
                }
            );

            header.append(sampleTitle);
            header.append(buttonAddSample);

            this.container = $('<ul class="dsform-parameters">');

            if (this.isFolded) {
                this.container.hide();
            }

            $(sampleTitle).on(
                'click' + namespace,
                _ => this.toggle()
            );

            $(this._parameters).each(
                (_index, parameter) => {
                    if (parameter.isSelected) {
                        return true;
                    }

                    this.container.append(parameter.getHtml(namespace));
                }
            );

            sample.append(header);
            sample.append(this.container);

            return sample;
        }

        /**
         * @param {Parameter} parameter 
         */
        addParameter(parameter) {
            this._parameters.push(parameter);
        }

        toggle() {
            if (this.isFolded) {
                this.unfold();
            } else {
                this.fold();
            }
        }

        fold() {
            this.isFolded = true;

            $(this.container).slideUp();
        }

        unfold() {
            this.isFolded = false;

            $(this.container).slideDown();
        }
    }

    class Parameter {
        /**
         * @param {object} data
         * @param {number} data.id
         * @param {string} data.name
         * @param {string} data.unit
         * @param {number} data.group
         * @param {number} data.sample
         * @param {boolean} [selected=false] 
         */
        constructor(data, selected = false) {
            this.id = data.id;
            this.name = data.name;
            this.unit = data.unit;
            this.group = data.group;
            this.sample = data.sample;
            this.isSelected = selected;
            this.onUpdate = () => {};
        }

        /**
         * @returns {HTMLLIElement}
         */
        getHtml(namespace) {
            const parameterElement = $('<li class="dsform-parameter">');

            const header = this._renderHeader(namespace);
            const body = this._renderBody(namespace);
        
            parameterElement.append(header);
            parameterElement.append(body);

            return parameterElement;
        }

        /**
         * @param {boolean} isSelected 
         */
        setSelected(isSelected) {
            this.isSelected = isSelected;

            this.onUpdate();
        }

        /**
         * @returns {HTMLDivElement}
         */
        _renderHeader(namespace) {
            const header = $('<div>');
            header.addClass('dsform-parameter-header');

            const buttonRemove = this._renderButton('<', 'dsform-button-remove');
            $(buttonRemove).on(
                'click' + namespace,
                _ => this.setSelected(false)
            );

            const buttonAdd = this._renderButton('>', 'dsform-button-add');
            $(buttonAdd).on(
                'click' + namespace,
                _ => this.setSelected(true)
            );

            const spanTitle = $('<span class="dsform-parameter-title">').html(this.name);

            buttonRemove.appendTo(header);
            spanTitle.appendTo(header);
            buttonAdd.appendTo(header);

            return header;
        }

        /**
         * @returns {HTMLDivElement}
         */
        _renderBody(namespace) {
            const body = $('<div class="measurement">');

            const measurementInput = $('<div class="measurement-input">');

            const elementId = $('<input type="hidden">');
            elementId.attr('value', this.id);
            measurementInput.append(elementId);

            const isAbnormal = $('<input type="hidden" value="0">');
            measurementInput.append(isAbnormal);

            const unitText = $('<span class="measurement-unit">');
            $(unitText).text(this.unit);

            const value = $('<input class="measurement-value" type="number">');
            value.attr('style', 'width: auto !important;');
            measurementInput.append(value);

            const inputButtons = this._renderInputButtons(value, isAbnormal, namespace);
            measurementInput.append(inputButtons);

            body.append(measurementInput);
            body.append(unitText);

            return body;
        }

        /**
         * @param {HTMLInputElement} input
         * @param {boolean} isAbnormal
         * 
         * @returns {HTMLDivElement}
         */
        _renderInputButtons(input, isAbnormal, namespace) {
            const container = $('<div class="measurement-input-buttons">');

            const switchText = $('<button class="measurement-input-switch measurement-input-switch-text">T</button>');
            switchText.on(
                'click' + namespace,
                (event) => {
                    event.preventDefault();

                    switchText.toggleClass('dsform-switch-on');

                    if (input.attr('type') === 'text') {
                        input.attr('type', 'number');
                    } else {
                        input.attr('type', 'text');
                    }
                }
            );

            const switchAbnormal = $('<button class="measurement-input-switch measurement-input-switch-abnormal">!</button>');
            switchAbnormal.on(
                'click' + namespace,
                (event) => {
                    event.preventDefault();

                    switchAbnormal.toggleClass('dsform-switch-on');

                    isAbnormal.attr('value', isAbnormal.attr('value') === "0" ? "1" : "0");
                    input.toggleClass('measurement-input-abnormal');
                }
            );

            container.append(switchText);
            container.append(switchAbnormal);

            return container;
        }

        /**
         * @param {string} title 
         * @param {string} className
         * 
         * @returns {HTMLInputElement}
         */
        _renderButton(title, className) {
            const button = $('<input>');
            button.addClass(className);
            button.addClass('action-btn');

            button.attr('type', 'button');
            button.attr('value', title);

            return button;
        }
    }

    /**
     * dsForm
     */
    $.widget('s3.dsForm', {

        /**
         * Default options
         *
         * @todo document options
         */
        options: {

        },

        /**
         * Create the widget
         */
        _create: function() {
            this.id = dsFormID;
            dsFormID += 1;

            this.eventNamespace = '.dsForm';
            this.body = $('<div id="dsform-body">');
            $(this.element).append(this.body);
        },

        /**
         * Update the widget options
         */
        _init: function() {
            // TODO: Get the data from endpoint
            /*
                TODO: 1, 3, 5

                1. in InlineValueSet.__call__:
                    Extraktion der Parameter-Details (Gruppe, Parameter)
                    -> Injektion ParameterJSON in widget (hidden input)

                    {
                        (wird clientseitig nach Name sortiert)
                        groups: {
                            id: {
                                name: <name>,
                                parameters: null => nachladen via API
                                            [] => keine Parameter vorhanden
                                            [[param-details], ...]
                            }
                            sample-types: {
                                id: {name: <name>}
                            }

                        }
                        groups: [[group-id, name]], 
                        parameters: [
                            group-id,
                            sample-type-id,
                            parameter-id,
                            name,
                            abrv,
                            qualitative-flag (true: diskrete Werteliste => SELECT, false: num. Wert = INPUT),
                            precision (für num. Werte),
                            values_valid ([value, value, value]/SELECT, [min, max]/INPUT),
                        ],
                        samples: [type-id, name]
                    }

                2. in InlineValueSet.extract:
                    Extraktion der Daten zum aktuellen Record (wenn vorhanden)
                    => Injektion des DataJSON in den real input


                Muss beim Inject in die js_opts -----------------------------------------------
                3. WIDGET OPTIONS
                fields: [result, status, status_reason, abnormal]
                options: {
                    // fieldname: [type, options, default]
                    // fieldname: ["options", options, default]
                    status: ["options:", [["PENDING", "Pending"], ...], "FINAL"],
                    status_reason: ["string", ""]
                    abnormal: ["boolean", false]
                }

                valueRequiredFor: {
                    result: {
                        status: ["PRELIMINARY", "FINAL"]
                    },
                    status_reason: {
                        status: ["FAILED"]
                    }
                }
                parameterURL: "/eden/med/parameter/xyz.json"
                ----------------------------------------------------------

                4. Client-seitige Verarbeitung dieser drei Teile
                    => Subform aus realen Daten, mit realem Input
                    => Aufbau/Aktualisierung des dataJSON im real input

                5. Nach Form submit:
                    - InlineValueSet.parse (Parsing des JSON) => von Inline Component
                    - Verarbeitung der Daten:

                    {
                        parameter-id: [id, _changed, _deleted, _error, result, status, status_reason, abnormal],
                    }

                    {
                        1: [null, true, false, null, "125", "FINAL", "", true], new record => CREATE
                        2: [263, false, true, null, "4.6", "FINAL, "", false], med_analysis_result #263 => UPDATE
                        ...
                    }

                    for each parameter-id:
                        if deleted-flag?
                            => delete record, if ID
                        elif changed-flag:
                            if record_id is NONE:
                                => new record (CREATE)
                            elif changed-flag:
                                => existing record ()

                        create a med_analysis_result
                            => analysis_id (=master_id)
                            => result
                            => status
                            => abnormal

            this.rawData = {
                parameters: [
                    {group: 0, sample: 0, id: 0, name: 'H-THC-COOH', unit: 'µg/l'},
                    {group: 0, sample: 0, id: 1, name: 'H-Benzoylecgonine', unit: 'µg/l'},
                    {group: 0, sample: 0, id: 2, name: 'H-Amphetamine', unit: 'µg/l'},
                    {group: 0, sample: 1, id: 3, name: 'U-THC-COOH', unit: 'µg/l'},
                    {group: 0, sample: 1, id: 4, name: 'U-Benzoylecgonine', unit: 'µg/l'},
                    {group: 0, sample: 1, id: 5, name: 'U-Amphetamine', unit: 'µg/l'},
                    {group: 1, sample: 2, id: 6, name: 'U-hCG', unit: 'IE/l'},
                ],
                groups: [
                    {id: 0, name: 'Drug tests'},
                    {id: 1, name: 'Pregnancy tests'},
                ],
                samples: [
                    {id: 0, name: 'Hair sample (Drug test)'},
                    {id: 1, name: 'Urine sample (Drug test)'},
                    {id: 2, name: 'Urine sample (Pregnancy test)'},
                ],
            };
            */
            this.rawData = JSON.parse($(this.element).find('.inline-valueset-parameters').val());

            this.data = this._loadData();

            this.refresh();
        },

        /**
         * Remove generated elements & reset other changes
         */
        _destroy: function() {
            $.cleanData(this.element);

            $.Widget.prototype.destroy.call(this);
        },

        /**
         * Redraw contents
         */
        refresh: function() {
            this._renderForm();
        },

        _renderFormRow: function(title, input) {
            const $label = $('<label>');
            $label.text(title);

            const container = $('<div>');
            container.append($label);
            container.append(input);

            return container;
        },

        _renderInputHeader: function() {
            const header = $('<div id="dsform-header">');

            const title = $('<div class="subheading">');
            title.text('Measurement');

            const $datetime = $('<input type="datetime-local">');
            $datetime.val(new Date().toISOString().match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/));

            const $status = $('<select>');

            $.each(
                ['Pending', 'Preliminary', 'Final'],
                (_index, stat) => {
                    const $option = $('<option>');
                    $option.text(stat);

                    $status.append($option);
                }
            );

            const invalid = $('<input type="checkbox">');

            header.append(title);
            header.append(this._renderFormRow('Date/Time', $datetime));
            header.append(this._renderFormRow('Status', $status));
            header.append(this._renderFormRow('Invalid', invalid));

            return header;
        },
     
        _renderBody: function() {
            this.body.empty();

            const parameterGroups = this._renderLeftColumn();
            const selection = this._renderSelection();

            this.selections = selection;

            const measurements = $('<div id="dsform-measurement">')
                .append(parameterGroups)
                .append(selection);

            this.body.append(this._renderFormRow('', measurements))

            parameterGroups.show();
            selection.show();
            measurements.show();
        },

        _renderForm: function() {
            this._renderBody();

            this.updateParameterSection();
            this.updateParameterSelection();
        },

        _renderSearchBar: function(parameterContainer) {
            const bar = $('<input type="search" id="filter" placeholder="Search">');
            bar.on(
                'input',
                _ => this.updateParameterSection()
            );

            return bar;
        },

        _loadData: function() {
            const groups = [];
            const samples = [];

            for (const parameter of this.rawData.parameters) {
                if (parameter.group !== undefined && !groups.hasOwnProperty(parameter.group)) {
                    // const groupName = this.rawData.groups.find(group => group.id === parameter.group).name;
                    const groupName = this.rawData.groups[parameter.group].name;
                    groups[parameter.group] = new Group(parameter.group, groupName);
                }

                if (!samples.hasOwnProperty(parameter.sample)) {
                    // const sampleName = this.rawData.samples.find(sample => sample.id === parameter.sample).name;
                    const sampleName = this.rawData.samples[parameter.sample].name;
                    const sample = new Sample(parameter.sample, sampleName);

                    samples[parameter.sample] = sample;
                    groups[parameter.group].addSample(sample);
                }

                const parameterInstance = new Parameter(parameter);
                parameterInstance.onUpdate = () => {
                    this.updateParameterSection();
                    this.updateParameterSelection();
                };

                samples[parameter.sample].addParameter(parameterInstance);
            }
            
            return groups;
        },

        updateParameterSection: function() {
            const groups = this._filterData();

            const container = $('#dsform-parameter-container');
            container.empty();

            for (const group of groups) {
                container.append(group.getHtml(this.eventNamespace));
            }
        },

        updateParameterSelection: function() {
            const selection = $('#dsform-items-selected');
            selection.empty();

            for (const group of this.data) {
                for (const sample of group._samples) {
                    for (const parameter of sample._parameters) {
                        if (!parameter.isSelected) {
                            continue;
                        }

                        selection.append(parameter.getHtml(this.eventNamespace));
                    }
                }
            }
        },

        /**
         * @returns {array<Group>}
         */
        _filterData: function() {
            const filterInput = $('#filter').val().trim();
            const prompts = filterInput.split(' ').filter(Boolean);
            const hasPrompts = prompts.length > 0 && prompts[0].trim() !== '';
            const groupsFiltered = [];

            for (const group of this.data) {
                const hasGroupMatch = !hasPrompts || this._hasMatch(prompts, group.name);

                const samplesFiltered = [];

                for (const sample of group._samples) {
                    const hasSampleMatch = !hasPrompts || this._hasMatch(prompts, sample.name);
                    const parametersUnselected = sample._parameters.filter(parameter => !parameter.isSelected);

                    if (parametersUnselected.length === 0) {
                        continue;
                    }

                    if ((hasGroupMatch || hasSampleMatch) && parametersUnselected.length > 0) {
                        samplesFiltered.push(sample);

                        continue;
                    }

                    const parametersFiltered = parametersUnselected.filter(
                        parameter => !hasPrompts || this._hasMatch(prompts, parameter.name)
                    );

                    if (parametersFiltered.length > 0) {
                        const clone = sample.clone();
                        clone._parameters = parametersFiltered;

                        samplesFiltered.push(clone);
                    }
                }

                if (samplesFiltered.length === 0) {
                    continue;
                }

                const clone = new Group(group.id, group.name);
                clone._samples = samplesFiltered;

                groupsFiltered.push(clone);
            }

            return groupsFiltered;
        },

        /**
         * @param {array<string>} prompts
         * @param {string} haystack
         * 
         * @returns {boolean}
         */
        _hasMatch: function(prompts, haystack) {
            for (const prompt of prompts) {
                if (prompt.trim() === '') {
                    continue;
                }

                if (haystack.toLowerCase().includes(prompt.toLowerCase())) {
                    return true;
                }
            }

            return false;
        },

        _renderLeftColumn: function() {
            const element = $('<div class="dsform-collection">');

            const parameterContainer = $('<div id="dsform-parameter-container">');
            const searchBar = this._renderSearchBar(parameterContainer);

            element.append(searchBar);
            element.append(parameterContainer);

            return element;
        },

        _renderSelection: function() {
            const selection = $('<ul id="dsform-items-selected">');

            return selection;
        },
    });
})(jQuery);
